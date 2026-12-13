import nodeSqlParser from "node-sql-parser";

const parser = new nodeSqlParser.Parser();

/** Подстановка вместо частей запроса, которые приходят из переменных. */
export const DYNAMIC_PLACEHOLDER = "__dyn__";

const SQL_START = /^\s*\(?\s*(select|insert|update|delete|replace)\b/i;

const COLUMN = "(?:`?[A-Za-z_][\\w$]*`?\\.)?`?[A-Za-z_][\\w$]*`?";
/** Начало настоящего SQL-запроса, а не фразы интерфейса вроде «Select your product from the list». */
const SQL_SHAPES = [
  new RegExp(`^\\s*\\(?\\s*select\\s+(?:\\*|distinct\\b|sql_calc_found_rows\\b|[A-Za-z_]+\\s*\\(|${COLUMN}\\s*(?:,|\\bfrom\\b|\\bas\\b)|\\d)`, "i"),
  /^\s*(?:insert|replace)\s+(?:low_priority\s+|delayed\s+|high_priority\s+|ignore\s+)*into\s+[`\w$.]+/i,
  /^\s*update\s+(?:low_priority\s+|ignore\s+)*[`\w$.]+\s+(?:as\s+\w+\s+|\w+\s+)?set\b/i,
  /^\s*delete\s+(?:low_priority\s+|quick\s+|ignore\s+)*from\s+[`\w$.]+/i,
];

export function looksLikeSql(text: string): boolean {
  return SQL_SHAPES.some((shape) => shape.test(text)) && (/^\s*\(?\s*select/i.test(text) ? /\bfrom\b/i.test(text) : true);
}

export interface SqlTables {
  reads: string[];
  writes: string[];
  confidence: "high" | "low";
}

const READ_TYPES = new Set(["select"]);
const WRITE_TYPES = new Set(["insert", "update", "delete", "replace"]);

function cleanTable(name: string): string | null {
  const table = name.replace(/[`"[\]]/g, "").trim().toLowerCase();
  if (table === "" || table === "null" || table.includes(DYNAMIC_PLACEHOLDER)) return null;
  return table;
}

function unique(values: Iterable<string>): string[] {
  return [...new Set(values)].sort();
}

/** Таблицы, которые запрос читает и пишет. Сначала парсер MySQL, при неудаче шаблон по ключевым словам. */
export function extractTables(sql: string): SqlTables {
  try {
    const list = parser.tableList(sql, { database: "MySQL" });
    const reads: string[] = [];
    const writes: string[] = [];
    for (const entry of list) {
      const [type = "", , name = ""] = entry.split("::");
      const table = cleanTable(name);
      if (!table) continue;
      if (WRITE_TYPES.has(type)) writes.push(table);
      else if (READ_TYPES.has(type)) reads.push(table);
    }
    return { reads: unique(reads), writes: unique(writes), confidence: "high" };
  } catch {
    return extractTablesByPattern(sql);
  }
}

const IDENT = "`?([A-Za-z_][A-Za-z0-9_$]*)`?(?:\\s*\\.\\s*`?([A-Za-z_][A-Za-z0-9_$]*)`?)?";

function collect(sql: string, pattern: string): string[] {
  const result: string[] = [];
  for (const match of sql.matchAll(new RegExp(pattern, "gi"))) {
    const table = cleanTable(match[2] ?? match[1] ?? "");
    if (table) result.push(table);
  }
  return result;
}

function extractTablesByPattern(sql: string): SqlTables {
  const statement = (SQL_START.exec(sql)?.[1] ?? "").toLowerCase();
  const writes =
    statement === "update"
      ? collect(sql, `\\bupdate\\s+(?:low_priority\\s+|ignore\\s+)*${IDENT}`)
      : statement === "delete"
        ? collect(sql, `\\bdelete\\s+(?:low_priority\\s+|quick\\s+|ignore\\s+)*from\\s+${IDENT}`)
        : statement === "insert" || statement === "replace"
          ? collect(sql, `\\binto\\s+${IDENT}`)
          : [];
  const reads = collect(sql, `\\b(?:from|join)\\s+${IDENT}`).filter((table) => !writes.includes(table));
  return { reads: unique(reads), writes: unique(writes), confidence: "low" };
}
