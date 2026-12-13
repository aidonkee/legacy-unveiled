import type { Language } from "./types";

const BY_EXTENSION: Record<string, Language> = {
  php: "php",
  php3: "php",
  php4: "php",
  php5: "php",
  phtml: "php",
  inc: "php",
  js: "javascript",
  mjs: "javascript",
  html: "html",
  htm: "html",
  sql: "sql",
  css: "css",
};

export function detectLanguage(path: string): Language {
  const dot = path.lastIndexOf(".");
  if (dot === -1 || dot < path.lastIndexOf("/")) return "other";
  return BY_EXTENSION[path.slice(dot + 1).toLowerCase()] ?? "other";
}

export function countLines(content: string): number {
  if (content.length === 0) return 0;
  const newlines = content.match(/\n/g)?.length ?? 0;
  return content.endsWith("\n") ? newlines : newlines + 1;
}

/** Нормализует путь внутри проекта: «/», без «.» и «..». Выход за корень → null. */
export function normalizePath(path: string): string | null {
  const parts: string[] = [];
  for (const part of path.replace(/\\/g, "/").split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) return null;
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  return parts.join("/");
}

export function dirname(path: string): string {
  const slash = path.lastIndexOf("/");
  return slash === -1 ? "" : path.slice(0, slash);
}

/** Разрешает ссылку из файла fromPath (относительную или от корня сайта) в путь проекта. */
export function resolveReference(fromPath: string, reference: string): string | null {
  const clean = reference.split(/[?#]/)[0] ?? "";
  if (clean === "" || /^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.startsWith("//")) return null;
  if (clean.startsWith("/")) return normalizePath(clean);
  return normalizePath(`${dirname(fromPath)}/${clean}`);
}
