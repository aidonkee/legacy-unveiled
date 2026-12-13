import type { Issue, SqlQuery } from "../types";
import { DYNAMIC_PLACEHOLDER, extractTables, looksLikeSql } from "../sql";
import { child, children, endLine, forEachChild, isNode, nameOf, parsePhp, startLine, str, type PhpNode } from "./ast";

export interface PhpSymbol {
  key: string;
  name: string;
  startLine: number;
  endLine: number;
}

export interface PhpInclude {
  ownerKey: string;
  /** Путь в том виде, как он записан, если его можно вычислить без выполнения кода. */
  target: string | null;
  /** Путь вычислен от каталога текущего файла (__DIR__, dirname(__FILE__)). */
  relativeToFile: boolean;
  line: number;
}

export interface PhpCall {
  ownerKey: string;
  name: string;
  line: number;
  /** Вызов стоит в повторяющейся части цикла. */
  inLoop: boolean;
}

export interface PhpFileFacts {
  functions: PhpSymbol[];
  classes: (PhpSymbol & { methods: PhpSymbol[] })[];
  includes: PhpInclude[];
  calls: PhpCall[];
  queries: SqlQuery[];
  inlineHtml: { ownerKey: string; raw: string; startLine: number }[];
  /** Ключи функций и методов, которые сами выполняют SQL-запросы. */
  queryOwners: string[];
  issues: Issue[];
  parseErrors: number;
}

// ---------------------------------------------------------------------------
// Справочники
// ---------------------------------------------------------------------------

const USER_INPUT = new Set(["_GET", "_POST", "_REQUEST", "_COOKIE", "_FILES"]);
const TAINTED_SERVER_KEYS = /^(PHP_SELF|REQUEST_URI|QUERY_STRING|PATH_INFO|HTTP_[A-Z_]+)$/;

/** Функции, удалённые или объявленные устаревшими в PHP 7–8. */
const DEPRECATED: Record<string, string> = {
  ereg: "removed in PHP 7, use preg_match()",
  eregi: "removed in PHP 7, use preg_match() with the i flag",
  ereg_replace: "removed in PHP 7, use preg_replace()",
  eregi_replace: "removed in PHP 7, use preg_replace()",
  split: "removed in PHP 7, use explode() or preg_split()",
  spliti: "removed in PHP 7, use preg_split()",
  sql_regcase: "removed in PHP 7",
  each: "removed in PHP 8, use foreach",
  create_function: "removed in PHP 8, use an anonymous function",
  call_user_method: "removed in PHP 7, use call_user_func()",
  call_user_method_array: "removed in PHP 7, use call_user_func_array()",
  session_register: "removed in PHP 5.4, use $_SESSION",
  session_unregister: "removed in PHP 5.4, use unset($_SESSION[...])",
  session_is_registered: "removed in PHP 5.4, use isset($_SESSION[...])",
  set_magic_quotes_runtime: "removed in PHP 7",
  magic_quotes_runtime: "removed in PHP 7",
  get_magic_quotes_gpc: "removed in PHP 8",
  import_request_variables: "removed in PHP 5.4",
  money_format: "removed in PHP 8, use NumberFormatter",
  utf8_encode: "deprecated in PHP 8.2, use mb_convert_encoding()",
  utf8_decode: "deprecated in PHP 8.2, use mb_convert_encoding()",
};
const DEPRECATED_PREFIX = "mysql_";

const SQL_FUNCTION_SINKS: Record<string, (argCount: number) => number> = {
  mysql_query: () => 0,
  mysql_unbuffered_query: () => 0,
  mysql_db_query: () => 1,
  mysqli_query: () => 1,
  mysqli_multi_query: () => 1,
  mysqli_real_query: () => 1,
  mysqli_prepare: () => 1,
  pg_query: (n) => (n >= 2 ? 1 : 0),
  sqlite_query: (n) => (n >= 2 ? 1 : 0),
  mssql_query: () => 0,
  odbc_exec: () => 1,
};
const SQL_METHOD_SINKS = new Set(["query", "exec", "multi_query", "real_query", "unbuffered_query", "prepare"]);

const SANITIZE_ALL = new Set([
  "intval", "floatval", "doubleval", "boolval", "abs", "count", "strlen", "md5", "sha1", "crc32", "hash",
  "password_hash", "is_numeric", "ctype_digit", "round", "floor", "ceil", "number_format", "isset", "empty",
]);
const SANITIZE_SQL = new Set([
  "mysql_real_escape_string", "mysql_escape_string", "mysqli_real_escape_string", "addslashes",
  "pg_escape_string", "pg_escape_literal", "sqlite_escape_string",
]);
const SANITIZE_SQL_METHODS = new Set(["real_escape_string", "escape_string", "quote"]);
const SANITIZE_HTML = new Set(["htmlspecialchars", "htmlentities", "strip_tags", "urlencode", "rawurlencode"]);
const PROPAGATE = new Set([
  "trim", "ltrim", "rtrim", "chop", "strtolower", "strtoupper", "ucfirst", "ucwords", "lcfirst", "substr",
  "mb_substr", "str_replace", "str_ireplace", "preg_replace", "sprintf", "vsprintf", "implode", "join",
  "stripslashes", "urldecode", "rawurldecode", "base64_decode", "nl2br", "str_pad", "wordwrap", "strrev",
  "html_entity_decode", "htmlspecialchars_decode", "array_map", "current", "reset", "end", "stripcslashes",
]);

const CREDENTIAL_NAME = /(^|_)(pass|passwd|password|pwd|secret|api_?key|auth_?token|access_?token)$/i;
const CONNECT_PASSWORD_ARG: Record<string, number> = { mysql_connect: 2, mysql_pconnect: 2, mysqli_connect: 2, mysqli: 2, pdo: 2 };

// ---------------------------------------------------------------------------
// Taint: данные пользователя без экранирования
// ---------------------------------------------------------------------------

interface Taint {
  sql: boolean;
  html: boolean;
  source: string | null;
}

const CLEAN: Taint = { sql: false, html: false, source: null };

function merge(a: Taint, b: Taint): Taint {
  return { sql: a.sql || b.sql, html: a.html || b.html, source: a.source ?? b.source };
}

type Scope = Map<string, Taint>;

function variableName(node: PhpNode | null): string | null {
  if (!node || node.kind !== "variable") return null;
  return typeof node.name === "string" ? node.name : null;
}

function stringValue(node: PhpNode | null): string | null {
  if (!node) return null;
  if (node.kind === "string") return str(node, "value");
  if (node.kind === "number") return str(node, "value");
  return null;
}

function callName(node: PhpNode): string | null {
  const what = child(node, "what");
  if (what?.kind === "name") return nameOf(what)?.replace(/^\\/, "").toLowerCase() ?? null;
  return null;
}

function methodName(node: PhpNode): string | null {
  const what = child(node, "what");
  if (what && (what.kind === "propertylookup" || what.kind === "nullsafepropertylookup" || what.kind === "staticlookup")) {
    const offset = child(what, "offset");
    return offset ? (nameOf(offset)?.toLowerCase() ?? null) : null;
  }
  return null;
}

function superglobalAccess(node: PhpNode): string | null {
  // $_GET['id'] → offsetlookup(what=variable _GET, offset=string id)
  let base: PhpNode | null = node;
  let key: string | null = null;
  while (base && base.kind === "offsetlookup") {
    key = stringValue(child(base, "offset")) ?? key;
    base = child(base, "what");
  }
  const name = variableName(base);
  if (!name) return null;
  if (USER_INPUT.has(name)) return key ? `$${name}['${key}']` : `$${name}`;
  if (name === "_SERVER" && key && TAINTED_SERVER_KEYS.test(key)) return `$_SERVER['${key}']`;
  return null;
}

function evalTaint(node: PhpNode | null, scope: Scope): Taint {
  if (!node) return CLEAN;
  switch (node.kind) {
    case "variable": {
      const name = variableName(node);
      if (name && USER_INPUT.has(name)) return { sql: true, html: true, source: `$${name}` };
      return (name && scope.get(name)) || CLEAN;
    }
    case "offsetlookup": {
      const access = superglobalAccess(node);
      if (access) return { sql: true, html: true, source: access };
      return evalTaint(child(node, "what"), scope);
    }
    case "propertylookup":
    case "nullsafepropertylookup":
      return evalTaint(child(node, "what"), scope);
    case "encapsed":
      return children(node, "value").reduce((acc, part) => merge(acc, evalTaint(child(part, "expression"), scope)), CLEAN);
    case "encapsedpart":
      return evalTaint(child(node, "expression"), scope);
    case "bin": {
      const type = str(node, "type");
      if (type === "." || type === "??") return merge(evalTaint(child(node, "left"), scope), evalTaint(child(node, "right"), scope));
      return CLEAN;
    }
    case "retif":
      return merge(evalTaint(child(node, "trueExpr"), scope), evalTaint(child(node, "falseExpr"), scope));
    case "cast": {
      const type = str(node, "type");
      return type === "string" ? evalTaint(child(node, "expr"), scope) : CLEAN;
    }
    case "parenthesis":
      return evalTaint(child(node, "inner"), scope);
    case "assign":
      return evalTaint(child(node, "right"), scope);
    case "array":
      return children(node, "items").reduce((acc, item) => merge(acc, evalTaint(child(item, "value"), scope)), CLEAN);
    case "call": {
      const args = children(node, "arguments");
      const argsTaint = args.reduce((acc, arg) => merge(acc, evalTaint(arg, scope)), CLEAN);
      const fn = callName(node);
      if (fn) {
        if (SANITIZE_ALL.has(fn)) return CLEAN;
        if (SANITIZE_SQL.has(fn)) return { ...argsTaint, sql: false };
        if (SANITIZE_HTML.has(fn)) return { ...argsTaint, html: false };
        if (PROPAGATE.has(fn)) return argsTaint;
        return CLEAN;
      }
      const method = methodName(node);
      if (method && SANITIZE_SQL_METHODS.has(method)) return { ...argsTaint, sql: false };
      return CLEAN;
    }
    default:
      return CLEAN;
  }
}

// ---------------------------------------------------------------------------
// Текст строковых выражений (для поиска SQL)
// ---------------------------------------------------------------------------

interface StringText {
  text: string;
  dynamic: boolean;
}

function stringText(node: PhpNode | null): StringText | null {
  if (!node) return null;
  switch (node.kind) {
    case "string":
      return { text: str(node, "value") ?? "", dynamic: false };
    case "nowdoc":
      return { text: str(node, "value") ?? "", dynamic: false };
    case "encapsed": {
      let text = "";
      for (const part of children(node, "value")) {
        const expression = child(part, "expression");
        if (expression?.kind === "string") text += str(expression, "value") ?? "";
        else text += DYNAMIC_PLACEHOLDER;
      }
      return { text, dynamic: true };
    }
    case "bin": {
      if (str(node, "type") !== ".") return null;
      const left = stringText(child(node, "left")) ?? { text: DYNAMIC_PLACEHOLDER, dynamic: true };
      const right = stringText(child(node, "right")) ?? { text: DYNAMIC_PLACEHOLDER, dynamic: true };
      return { text: left.text + right.text, dynamic: left.dynamic || right.dynamic };
    }
    case "parenthesis":
      return stringText(child(node, "inner"));
    default:
      return null;
  }
}

function isStringExpression(node: PhpNode): boolean {
  return node.kind === "string" || node.kind === "encapsed" || node.kind === "nowdoc" || (node.kind === "bin" && str(node, "type") === ".");
}

// ---------------------------------------------------------------------------
// Пути include/require
// ---------------------------------------------------------------------------

function isFileDirExpression(node: PhpNode | null): boolean {
  if (!node) return false;
  if (node.kind === "magic") return str(node, "value")?.toUpperCase() === "__DIR__";
  if (node.kind === "call" && callName(node) === "dirname") {
    const [arg] = children(node, "arguments");
    return arg?.kind === "magic" && str(arg, "value")?.toUpperCase() === "__FILE__";
  }
  return false;
}

function includeTarget(node: PhpNode | null): { target: string; relativeToFile: boolean } | null {
  if (!node) return null;
  if (node.kind === "parenthesis") return includeTarget(child(node, "inner"));
  if (node.kind === "bin" && str(node, "type") === ".") {
    const left = child(node, "left");
    if (isFileDirExpression(left)) {
      const rest = stringText(child(node, "right"));
      return rest && !rest.dynamic ? { target: rest.text, relativeToFile: true } : null;
    }
  }
  const text = stringText(node);
  return text && !text.dynamic ? { target: text.text, relativeToFile: false } : null;
}

/**
 * Строка, с которой начинается текст inline-HTML. php-parser ставит начало узла на закрывающий тег «?>»,
 * а перевод строки сразу после него PHP съедает, поэтому строку считаем по смещению самого текста.
 */
function inlineStartLine(content: string, node: PhpNode, raw: string): number {
  const location = node.loc?.start as { offset?: unknown } | undefined;
  const from = typeof location?.offset === "number" ? Math.max(0, location.offset - 2) : 0;
  const index = raw === "" ? -1 : content.indexOf(raw, from);
  if (index === -1) return startLine(node);
  let line = 1;
  for (let i = 0; i < index; i += 1) if (content.charCodeAt(i) === 10) line += 1;
  return line;
}

// ---------------------------------------------------------------------------
// Анализ файла
// ---------------------------------------------------------------------------

interface Context {
  ownerKey: string;
  scope: Scope;
  loopDepth: number;
  inStringExpression: boolean;
  className: string | null;
}

/** Части цикла, которые выполняются многократно. */
const REPEATED_PARTS: Record<string, Set<string>> = {
  for: new Set(["body", "test", "increment"]),
  foreach: new Set(["body"]),
  while: new Set(["body", "test"]),
  do: new Set(["body", "test"]),
};

export function analyzePhpFile(path: string, content: string): PhpFileFacts {
  const facts: PhpFileFacts = {
    functions: [],
    classes: [],
    includes: [],
    calls: [],
    queries: [],
    inlineHtml: [],
    queryOwners: [],
    issues: [],
    parseErrors: 0,
  };
  const queryOwners = new Set<string>();
  const fileKey = `file:${path}`;
  const { ast, errors } = parsePhp(content, path);
  facts.parseErrors = errors.length;
  for (const error of errors) {
    facts.issues.push({
      ruleId: "parse-error",
      severity: "info",
      message: `PHP parser could not fully read this file: ${error.message}`,
      path,
      startLine: error.line,
      endLine: error.line,
    });
  }

  const issue = (node: PhpNode, data: Omit<Issue, "path" | "startLine" | "endLine">) =>
    facts.issues.push({ ...data, path, startLine: startLine(node), endLine: endLine(node) });

  function reportCredential(node: PhpNode, name: string, value: string | null) {
    if (!value || value.length < 3) return;
    issue(node, {
      ruleId: "hardcoded-credentials",
      severity: "high",
      message: `Credential "${name}" is hardcoded in source code. Move it to environment variables or a secret store.`,
      evidence: { name },
    });
  }

  function checkSqlSink(node: PhpNode, queryArg: PhpNode | undefined, ctx: Context, sinkName: string) {
    queryOwners.add(ctx.ownerKey);
    if (ctx.loopDepth > 0) {
      issue(node, {
        ruleId: "query-in-loop",
        severity: "medium",
        message: `Database query "${sinkName}" runs inside a loop (N+1 queries). Fetch the data with one query before the loop.`,
        evidence: { sink: sinkName },
      });
    }
    if (!queryArg) return;
    const taint = evalTaint(queryArg, ctx.scope);
    if (taint.sql) {
      issue(node, {
        ruleId: "sql-injection",
        severity: "critical",
        message: `User input ${taint.source ?? ""} reaches SQL query "${sinkName}" without escaping. Use prepared statements with bound parameters.`.replace("  ", " "),
        evidence: { sink: sinkName, source: taint.source ?? "unknown" },
      });
    }
  }

  function checkOutput(expressions: PhpNode[], ctx: Context, sinkName: string) {
    for (const expression of expressions) {
      const taint = evalTaint(expression, ctx.scope);
      if (taint.html) {
        issue(expression, {
          ruleId: "xss",
          severity: "high",
          message: `User input ${taint.source ?? ""} is printed with "${sinkName}" without HTML escaping. Wrap it in htmlspecialchars().`.replace("  ", " "),
          evidence: { sink: sinkName, source: taint.source ?? "unknown" },
        });
        return;
      }
    }
  }

  function handleCall(node: PhpNode, ctx: Context) {
    const args = children(node, "arguments");
    const fn = callName(node);
    if (fn) {
      facts.calls.push({ ownerKey: ctx.ownerKey, name: fn, line: startLine(node), inLoop: ctx.loopDepth > 0 });
      const deprecatedReason = DEPRECATED[fn] ?? (fn.startsWith(DEPRECATED_PREFIX) ? "the mysql extension was removed in PHP 7, use PDO or mysqli" : null);
      if (deprecatedReason) {
        issue(node, {
          ruleId: "deprecated-function",
          severity: "medium",
          message: `${fn}() is obsolete: ${deprecatedReason}.`,
          evidence: { function: fn },
        });
      }
      if (fn === "extract") {
        const source = args[0] ? evalTaint(args[0], ctx.scope).source : null;
        issue(node, {
          ruleId: "extract",
          severity: source ? "high" : "medium",
          message: source
            ? `extract(${source}) turns request parameters into variables and lets users overwrite any variable.`
            : "extract() creates variables implicitly and can overwrite existing ones.",
          evidence: { function: fn },
        });
      }
      if (fn === "import_request_variables" || ((fn === "ini_get" || fn === "ini_set") && stringValue(args[0] ?? null)?.toLowerCase() === "register_globals")) {
        issue(node, {
          ruleId: "register-globals",
          severity: "high",
          message: "Code relies on register_globals, which was removed in PHP 5.4: request parameters must be read from $_GET/$_POST explicitly.",
          evidence: { function: fn },
        });
      }
      if (fn === "error_reporting" && stringValue(args[0] ?? null) === "0") {
        issue(node, {
          ruleId: "errors-suppressed",
          severity: "low",
          message: "error_reporting(0) hides all errors, so failures go unnoticed. Log errors instead of disabling them.",
        });
      }
      if (fn === "define") {
        const name = stringValue(args[0] ?? null);
        if (name && CREDENTIAL_NAME.test(name)) reportCredential(node, name, stringValue(args[1] ?? null));
      }
      const passwordIndex = CONNECT_PASSWORD_ARG[fn];
      if (passwordIndex !== undefined) reportCredential(node, `${fn}() password`, stringValue(args[passwordIndex] ?? null));
      const sinkArg = SQL_FUNCTION_SINKS[fn];
      if (sinkArg) checkSqlSink(node, args[sinkArg(args.length)], ctx, fn);
      return;
    }
    const method = methodName(node);
    if (method && SQL_METHOD_SINKS.has(method)) checkSqlSink(node, args[0], ctx, `->${method}()`);
  }

  function handleStringExpression(node: PhpNode, ctx: Context) {
    const text = stringText(node);
    if (!text || !looksLikeSql(text.text)) return;
    const tables = extractTables(text.text);
    facts.queries.push({
      path,
      startLine: startLine(node),
      endLine: endLine(node),
      text: text.text.trim(),
      dynamic: text.dynamic,
      reads: tables.reads,
      writes: tables.writes,
      confidence: tables.confidence,
      ownerKey: ctx.ownerKey,
    });
  }

  function visit(node: PhpNode, ctx: Context): void {
    switch (node.kind) {
      case "function": {
        const name = nameOf(node) ?? "anonymous";
        const key = `function:${path}#${name}`;
        facts.functions.push({ key, name, startLine: startLine(node), endLine: endLine(node) });
        const inner: Context = { ownerKey: key, scope: new Map(), loopDepth: 0, inStringExpression: false, className: null };
        forEachChild(node, (c) => visit(c, inner));
        return;
      }
      case "class":
      case "trait":
      case "interface": {
        const name = nameOf(node) ?? "anonymous";
        const key = `class:${path}#${name}`;
        facts.classes.push({ key, name, startLine: startLine(node), endLine: endLine(node), methods: [] });
        forEachChild(node, (c) => visit(c, { ...ctx, className: name }));
        return;
      }
      case "method": {
        const name = nameOf(node) ?? "anonymous";
        const className = ctx.className ?? "anonymous";
        const key = `method:${path}#${className}::${name}`;
        const owner = facts.classes.find((c) => c.name === className);
        owner?.methods.push({ key, name, startLine: startLine(node), endLine: endLine(node) });
        const inner: Context = { ownerKey: key, scope: new Map(), loopDepth: 0, inStringExpression: false, className };
        forEachChild(node, (c) => visit(c, inner));
        return;
      }
      case "closure":
      case "arrowfunc": {
        forEachChild(node, (c) => visit(c, { ...ctx, scope: new Map(ctx.scope), loopDepth: 0 }));
        return;
      }
      case "assign": {
        const left = child(node, "left");
        const right = child(node, "right");
        const name = variableName(left);
        if (name) {
          const taint = evalTaint(right, ctx.scope);
          const operator = str(node, "operator");
          ctx.scope.set(name, operator === ".=" ? merge(ctx.scope.get(name) ?? CLEAN, taint) : taint);
          if (CREDENTIAL_NAME.test(name)) reportCredential(node, `$${name}`, stringValue(right));
        }
        break;
      }
      case "entry": {
        const key = stringValue(child(node, "key"));
        if (key && CREDENTIAL_NAME.test(key)) reportCredential(node, `'${key}'`, stringValue(child(node, "value")));
        break;
      }
      case "constant": {
        const name = nameOf(node);
        if (name && CREDENTIAL_NAME.test(name)) reportCredential(node, name, stringValue(child(node, "value")));
        break;
      }
      case "call":
        handleCall(node, ctx);
        break;
      case "new": {
        const className = nameOf(child(node, "what"))?.replace(/^\\/, "").toLowerCase();
        const passwordIndex = className ? CONNECT_PASSWORD_ARG[className] : undefined;
        if (className && passwordIndex !== undefined) {
          reportCredential(node, `new ${className}() password`, stringValue(children(node, "arguments")[passwordIndex] ?? null));
        }
        break;
      }
      case "eval":
        issue(node, {
          ruleId: "eval",
          severity: evalTaint(child(node, "source"), ctx.scope).sql ? "critical" : "high",
          message: "eval() executes arbitrary PHP code. Replace it with explicit logic.",
        });
        break;
      case "echo":
        checkOutput(children(node, "expressions"), ctx, node.shortForm === true ? "<?=" : "echo");
        break;
      case "print":
        checkOutput([child(node, "expression")].filter(isNode), ctx, "print");
        break;
      case "include": {
        const resolved = includeTarget(child(node, "target"));
        facts.includes.push({
          ownerKey: ctx.ownerKey,
          target: resolved?.target ?? null,
          relativeToFile: resolved?.relativeToFile ?? false,
          line: startLine(node),
        });
        break;
      }
      case "inline": {
        // value: то, что PHP действительно выводит (без перевода строки, съеденного после «?>»).
        const raw = str(node, "value") ?? str(node, "raw") ?? "";
        facts.inlineHtml.push({ ownerKey: ctx.ownerKey, raw, startLine: inlineStartLine(content, node, raw) });
        break;
      }
      default:
        break;
    }

    let next = ctx;
    if (!ctx.inStringExpression && isStringExpression(node)) {
      handleStringExpression(node, ctx);
      next = { ...ctx, inStringExpression: true };
    }
    const repeated = REPEATED_PARTS[node.kind];
    if (repeated) {
      // Повторяется только тело цикла (и условие while), а не выражение-источник foreach или инициализация for.
      const inLoop = { ...next, loopDepth: next.loopDepth + 1 };
      for (const [key, value] of Object.entries(node)) {
        if (key === "loc") continue;
        const target = repeated.has(key) ? inLoop : next;
        if (Array.isArray(value)) value.filter(isNode).forEach((c) => visit(c, target));
        else if (isNode(value)) visit(value, target);
      }
      return;
    }
    forEachChild(node, (c) => visit(c, next));
  }

  visit(ast, { ownerKey: fileKey, scope: new Map(), loopDepth: 0, inStringExpression: false, className: null });
  facts.queryOwners = [...queryOwners];
  return facts;
}
