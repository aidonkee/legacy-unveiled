export interface SourceFile {
  /** Путь относительно корня проекта, через «/». */
  path: string;
  content: string;
}

export type Language = "php" | "javascript" | "html" | "sql" | "css" | "other";

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export const RULE_IDS = [
  "sql-injection",
  "xss",
  "deprecated-function",
  "eval",
  "extract",
  "register-globals",
  "hardcoded-credentials",
  "query-in-loop",
  "errors-suppressed",
  "parse-error",
] as const;
export type RuleId = (typeof RULE_IDS)[number];

export interface Issue {
  ruleId: RuleId;
  severity: Severity;
  message: string;
  path: string;
  startLine: number;
  endLine: number;
  evidence?: Record<string, string | number | boolean | string[]>;
}

export type NodeKind = "file" | "function" | "class" | "method" | "table" | "endpoint" | "page" | "form";
export type EdgeKind = "includes" | "calls" | "reads_table" | "writes_table" | "requests" | "submits" | "defines";

export interface GraphNode {
  key: string;
  kind: NodeKind;
  label: string;
  path?: string;
  startLine?: number;
  endLine?: number;
  data?: Record<string, string | number | boolean | string[]>;
}

export interface GraphEdge {
  kind: EdgeKind;
  source: string;
  target: string;
  /** Файл и строки, откуда взято ребро. */
  path: string;
  startLine: number;
  endLine: number;
}

export interface SqlQuery {
  path: string;
  startLine: number;
  endLine: number;
  text: string;
  /** Части запроса подставляются из переменных во время выполнения. */
  dynamic: boolean;
  reads: string[];
  writes: string[];
  /** Таблицы определены парсером SQL (high) или по шаблону, когда парсер не справился (low). */
  confidence: "high" | "low";
  /** Ключ узла графа, внутри которого стоит запрос (файл или функция). */
  ownerKey: string;
}

export interface FileSummary {
  path: string;
  language: Language;
  lineCount: number;
  parseErrors: number;
}

export interface AnalysisResult {
  files: FileSummary[];
  issues: Issue[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  queries: SqlQuery[];
}
