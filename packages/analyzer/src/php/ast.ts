import { Engine } from "php-parser";

/** Узел AST php-parser. Поля зависят от kind, поэтому читаются через помощники ниже. */
export interface PhpNode {
  kind: string;
  loc?: { start: { line: number; column: number }; end: { line: number; column: number } } | null;
  [key: string]: unknown;
}

export interface PhpParseResult {
  ast: PhpNode;
  errors: { message: string; line: number }[];
}

const engine = new Engine({
  parser: { php8: true, suppressErrors: true, extractDoc: false },
  ast: { withPositions: true },
  lexer: { short_tags: true, asp_tags: false },
});

export function parsePhp(code: string, path: string): PhpParseResult {
  const ast = engine.parseCode(code, path) as unknown as PhpNode & { errors?: unknown[] };
  const errors = (ast.errors ?? []).map((error) => {
    const e = error as { message?: unknown; line?: unknown; loc?: { start?: { line?: unknown } } };
    const line = typeof e.line === "number" ? e.line : typeof e.loc?.start?.line === "number" ? e.loc.start.line : 1;
    return { message: typeof e.message === "string" ? e.message : "parse error", line };
  });
  return { ast, errors };
}

export function isNode(value: unknown): value is PhpNode {
  return typeof value === "object" && value !== null && typeof (value as { kind?: unknown }).kind === "string";
}

export function child(node: PhpNode, key: string): PhpNode | null {
  const value = node[key];
  return isNode(value) ? value : null;
}

export function children(node: PhpNode, key: string): PhpNode[] {
  const value = node[key];
  return Array.isArray(value) ? value.filter(isNode) : [];
}

export function str(node: PhpNode, key: string): string | null {
  const value = node[key];
  return typeof value === "string" ? value : null;
}

export function startLine(node: PhpNode): number {
  return node.loc?.start.line ?? 1;
}

export function endLine(node: PhpNode): number {
  return node.loc?.end.line ?? startLine(node);
}

/** Имя узла: у name, identifier, variable это строка, у некоторых узлов вложенный identifier. */
export function nameOf(node: PhpNode | null): string | null {
  if (!node) return null;
  const direct = node.name;
  if (typeof direct === "string") return direct;
  if (isNode(direct)) return nameOf(direct);
  return null;
}

/** Обходит все дочерние узлы в порядке исходного кода. */
export function forEachChild(node: PhpNode, visit: (child: PhpNode) => void): void {
  for (const [key, value] of Object.entries(node)) {
    if (key === "loc" || key === "leadingComments" || key === "trailingComments") continue;
    if (Array.isArray(value)) {
      for (const item of value) if (isNode(item)) visit(item);
    } else if (isNode(value)) {
      visit(value);
    }
  }
}
