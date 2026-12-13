import { parse } from "@babel/parser";
import type { Node } from "@babel/types";

export interface HttpRequestRef {
  url: string;
  method: string | null;
  line: number;
  via: string;
}

const JQUERY = new Set(["$", "jQuery"]);
const JQUERY_METHODS: Record<string, string | null> = { ajax: null, post: "POST", get: "GET", getJSON: "GET", getScript: "GET" };

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && typeof (value as { type?: unknown }).type === "string";
}

/** Статическая часть URL: строка, шаблон без подстановок или начало конкатенации. */
function staticUrl(node: Node | null | undefined): string | null {
  if (!node) return null;
  if (node.type === "StringLiteral") return node.value;
  if (node.type === "TemplateLiteral") return node.quasis[0]?.value.cooked ?? null;
  if (node.type === "BinaryExpression" && node.operator === "+") return staticUrl(node.left as Node);
  return null;
}

function propertyName(node: Node): string | null {
  if (node.type === "Identifier") return node.name;
  if (node.type === "StringLiteral") return node.value;
  return null;
}

function objectProperty(node: Node | undefined, name: string): Node | null {
  if (node?.type !== "ObjectExpression") return null;
  for (const property of node.properties) {
    if (property.type === "ObjectProperty" && propertyName(property.key as Node) === name) return property.value as Node;
  }
  return null;
}

function requestFromCall(node: Node & { type: "CallExpression" }): Omit<HttpRequestRef, "line"> | null {
  const callee = node.callee;
  const args = node.arguments as Node[];
  if (callee.type === "Identifier" && callee.name === "fetch") {
    const url = staticUrl(args[0]);
    const method = staticUrl(objectProperty(args[1], "method"));
    return url ? { url, method: method?.toUpperCase() ?? "GET", via: "fetch" } : null;
  }
  if (callee.type !== "MemberExpression" || callee.property.type !== "Identifier") return null;
  const method = callee.property.name;
  if (callee.object.type === "Identifier" && JQUERY.has(callee.object.name) && method in JQUERY_METHODS) {
    if (method === "ajax") {
      const options = args[0]?.type === "ObjectExpression" ? args[0] : args[1];
      const url = args[0]?.type === "ObjectExpression" ? staticUrl(objectProperty(args[0], "url")) : staticUrl(args[0]);
      const type = staticUrl(objectProperty(options, "type") ?? objectProperty(options, "method"));
      return url ? { url, method: type?.toUpperCase() ?? "GET", via: "$.ajax" } : null;
    }
    const url = staticUrl(args[0]);
    return url ? { url, method: JQUERY_METHODS[method] ?? null, via: `$.${method}` } : null;
  }
  if (method === "load") {
    const url = staticUrl(args[0]);
    return url ? { url: url.split(" ")[0] ?? url, method: "GET", via: ".load" } : null;
  }
  if (method === "open" && args.length >= 2) {
    const verb = staticUrl(args[0]);
    const url = staticUrl(args[1]);
    return url && verb ? { url, method: verb.toUpperCase(), via: "XMLHttpRequest" } : null;
  }
  return null;
}

export interface JsFacts {
  requests: HttpRequestRef[];
  parseErrors: number;
}

/** Находит HTTP-запросы из JavaScript (jQuery AJAX, fetch, XMLHttpRequest). lineOffset сдвигает номера строк для встроенных скриптов. */
export function analyzeJavaScript(code: string, lineOffset = 0): JsFacts {
  let ast: Node;
  let parseErrors = 0;
  try {
    const file = parse(code, {
      sourceType: "unambiguous",
      errorRecovery: true,
      allowReturnOutsideFunction: true,
      allowAwaitOutsideFunction: true,
    });
    parseErrors = file.errors?.length ?? 0;
    ast = file as unknown as Node;
  } catch {
    return { requests: [], parseErrors: 1 };
  }
  const requests: HttpRequestRef[] = [];
  const stack: Node[] = [ast];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!node) break;
    if (node.type === "CallExpression") {
      const request = requestFromCall(node);
      if (request) requests.push({ ...request, line: (node.loc?.start.line ?? 1) + lineOffset });
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === "loc" || key === "leadingComments" || key === "trailingComments" || key === "innerComments") continue;
      if (Array.isArray(value)) {
        for (const item of value) if (isNode(item)) stack.push(item);
      } else if (isNode(value)) {
        stack.push(value);
      }
    }
  }
  requests.sort((a, b) => a.line - b.line);
  return { requests, parseErrors };
}
