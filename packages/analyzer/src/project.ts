import { analyzeHtml, type HtmlFacts } from "./html";
import { analyzeJavaScript, type HttpRequestRef } from "./js";
import { countLines, detectLanguage, dirname, normalizePath, resolveReference } from "./language";
import { analyzePhpFile } from "./php/analyze";
import type { AnalysisResult, EdgeKind, FileSummary, GraphEdge, GraphNode, Issue, SourceFile, SqlQuery } from "./types";

const fileKey = (path: string) => `file:${path}`;

class GraphBuilder {
  private readonly nodes = new Map<string, GraphNode>();
  private readonly edges = new Map<string, GraphEdge>();

  addNode(node: GraphNode): void {
    if (!this.nodes.has(node.key)) this.nodes.set(node.key, node);
  }

  /** Одно ребро на тройку (вид, источник, цель): хранится первое место в коде. */
  addEdge(edge: GraphEdge): void {
    const id = `${edge.kind}|${edge.source}|${edge.target}`;
    if (!this.edges.has(id)) this.edges.set(id, edge);
  }

  result(): { nodes: GraphNode[]; edges: GraphEdge[] } {
    const nodes = [...this.nodes.values()].sort((a, b) => a.key.localeCompare(b.key));
    const edges = [...this.edges.values()]
      .filter((e) => this.nodes.has(e.source) && this.nodes.has(e.target))
      .sort((a, b) => a.path.localeCompare(b.path) || a.startLine - b.startLine || a.kind.localeCompare(b.kind));
    return { nodes, edges };
  }
}

/** Детерминированный разбор проекта: проблемы, граф зависимостей, SQL-запросы. Без ИИ. */
export function analyzeProject(files: readonly SourceFile[]): AnalysisResult {
  const graph = new GraphBuilder();
  const issues: Issue[] = [];
  const queries: SqlQuery[] = [];
  const summaries: FileSummary[] = [];
  const paths = new Set(files.map((f) => f.path));

  for (const file of files) {
    graph.addNode({ key: fileKey(file.path), kind: "file", label: file.path, path: file.path, data: { language: detectLanguage(file.path) } });
  }

  /** Цель HTTP-ссылки: файл проекта или внешний/неизвестный эндпоинт. */
  const httpTarget = (fromPath: string, url: string): string | null => {
    const resolved = resolveReference(fromPath, url);
    if (resolved === null) return null;
    if (paths.has(resolved)) return fileKey(resolved);
    const key = `endpoint:${resolved}`;
    graph.addNode({ key, kind: "endpoint", label: `/${resolved}` });
    return key;
  };

  /** baseForUrls: файл, от которого считаются относительные адреса (страница, где выполняется скрипт). */
  const addRequests = (path: string, ownerKey: string, requests: HttpRequestRef[], baseForUrls = path) => {
    for (const request of requests) {
      const target = httpTarget(baseForUrls, request.url);
      if (target) graph.addEdge({ kind: "requests", source: ownerKey, target, path, startLine: request.line, endLine: request.line });
    }
  };

  const addHtmlFacts = (path: string, ownerKey: string, facts: HtmlFacts) => {
    for (const form of facts.forms) {
      const target = form.action.trim() === "" ? fileKey(path) : httpTarget(path, form.action);
      if (target) graph.addEdge({ kind: "submits", source: ownerKey, target, path, startLine: form.line, endLine: form.endLine });
    }
    for (const link of facts.links) {
      const target = httpTarget(path, link.href);
      if (target) graph.addEdge({ kind: "requests", source: ownerKey, target, path, startLine: link.line, endLine: link.line });
    }
    for (const script of facts.scripts) {
      const resolved = resolveReference(path, script.src);
      if (resolved && paths.has(resolved)) {
        graph.addEdge({ kind: "includes", source: ownerKey, target: fileKey(resolved), path, startLine: script.line, endLine: script.line });
      }
    }
    addRequests(path, ownerKey, facts.requests);
  };

  const definitions = new Map<string, string[]>();
  const pendingCalls: { ownerKey: string; name: string; path: string; line: number; inLoop: boolean }[] = [];
  const queryOwners = new Set<string>();

  for (const file of files) {
    const language = detectLanguage(file.path);
    let parseErrors = 0;
    if (language === "php") {
      const facts = analyzePhpFile(file.path, file.content);
      parseErrors = facts.parseErrors;
      issues.push(...facts.issues);
      queries.push(...facts.queries);
      for (const fn of facts.functions) {
        graph.addNode({ key: fn.key, kind: "function", label: `${fn.name}()`, path: file.path, startLine: fn.startLine, endLine: fn.endLine });
        graph.addEdge({ kind: "defines", source: fileKey(file.path), target: fn.key, path: file.path, startLine: fn.startLine, endLine: fn.endLine });
        const lower = fn.name.toLowerCase();
        definitions.set(lower, [...(definitions.get(lower) ?? []), fn.key]);
      }
      for (const cls of facts.classes) {
        graph.addNode({ key: cls.key, kind: "class", label: cls.name, path: file.path, startLine: cls.startLine, endLine: cls.endLine });
        graph.addEdge({ kind: "defines", source: fileKey(file.path), target: cls.key, path: file.path, startLine: cls.startLine, endLine: cls.endLine });
        for (const method of cls.methods) {
          graph.addNode({ key: method.key, kind: "method", label: `${cls.name}::${method.name}()`, path: file.path, startLine: method.startLine, endLine: method.endLine });
          graph.addEdge({ kind: "defines", source: cls.key, target: method.key, path: file.path, startLine: method.startLine, endLine: method.endLine });
        }
      }
      for (const include of facts.includes) {
        if (include.target === null) continue;
        const candidates = include.relativeToFile
          ? [normalizePath(`${dirname(file.path)}/${include.target}`)]
          : [normalizePath(`${dirname(file.path)}/${include.target}`), normalizePath(include.target)];
        const target = candidates.find((c): c is string => c !== null && paths.has(c));
        if (target) graph.addEdge({ kind: "includes", source: include.ownerKey, target: fileKey(target), path: file.path, startLine: include.line, endLine: include.line });
      }
      for (const call of facts.calls) pendingCalls.push({ ...call, path: file.path });
      for (const owner of facts.queryOwners) queryOwners.add(owner);
      for (const fragment of facts.inlineHtml) addHtmlFacts(file.path, fragment.ownerKey, analyzeHtml(fragment.raw, fragment.startLine));
    } else if (language === "html") {
      addHtmlFacts(file.path, fileKey(file.path), analyzeHtml(file.content));
    } else if (language === "javascript") {
      const facts = analyzeJavaScript(file.content);
      parseErrors = facts.parseErrors;
      // Внешний скрипт выполняется в контексте страницы, а не своего каталога; страница неизвестна, берём корень сайта.
      addRequests(file.path, fileKey(file.path), facts.requests, "index.html");
    }
    summaries.push({ path: file.path, language, lineCount: countLines(file.content), parseErrors });
  }

  for (const call of pendingCalls) {
    const targets = definitions.get(call.name) ?? [];
    for (const target of targets) {
      graph.addEdge({ kind: "calls", source: call.ownerKey, target, path: call.path, startLine: call.line, endLine: call.line });
    }
    // N+1 через вызов: в цикле вызывается функция проекта, которая сама выполняет запрос.
    if (call.inLoop && targets.some((target) => queryOwners.has(target))) {
      issues.push({
        ruleId: "query-in-loop",
        severity: "medium",
        message: `${call.name}() runs a database query and is called inside a loop (N+1 queries). Load the data with one query before the loop.`,
        path: call.path,
        startLine: call.line,
        endLine: call.line,
        evidence: { function: call.name },
      });
    }
  }

  for (const query of queries) {
    const tableEdges: [EdgeKind, string[]][] = [
      ["reads_table", query.reads],
      ["writes_table", query.writes],
    ];
    for (const [kind, tables] of tableEdges) {
      for (const table of tables) {
        const key = `table:${table}`;
        graph.addNode({ key, kind: "table", label: table });
        graph.addEdge({ kind, source: query.ownerKey, target: key, path: query.path, startLine: query.startLine, endLine: query.endLine });
      }
    }
  }

  issues.sort((a, b) => a.path.localeCompare(b.path) || a.startLine - b.startLine || a.ruleId.localeCompare(b.ruleId));
  const { nodes, edges } = graph.result();
  return { files: summaries, issues, nodes, edges, queries };
}
