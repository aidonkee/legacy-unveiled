import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { analyzeProject } from "./project";
import type { SourceFile } from "./types";

function loadFixture(name: string): SourceFile[] {
  const root = join(import.meta.dirname, "..", "fixtures", name);
  const files: SourceFile[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir).sort()) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else files.push({ path: relative(root, full).split("\\").join("/"), content: readFileSync(full, "utf8") });
    }
  };
  walk(root);
  return files;
}

describe("фикстура legacy-shop: ожидаемые результаты выписаны вручную по коду фикстуры", () => {
  const result = analyzeProject(loadFixture("legacy-shop"));

  it("находит ровно ожидаемые проблемы на ожидаемых строках", () => {
    const found = result.issues.map((i) => `${i.path}:${i.startLine} ${i.ruleId}${i.evidence?.function ? ` ${String(i.evidence.function)}` : ""}`);
    expect(found).toEqual([
      "cart.php:5 deprecated-function mysql_query",
      "cart.php:5 query-in-loop",
      "inc/config.php:2 errors-suppressed",
      "inc/config.php:5 hardcoded-credentials",
      "inc/config.php:6 deprecated-function mysql_connect",
      "inc/config.php:7 deprecated-function mysql_select_db",
      "inc/functions.php:4 deprecated-function mysql_query",
      "inc/functions.php:5 deprecated-function mysql_fetch_assoc",
      "inc/functions.php:10 deprecated-function mysql_query",
      "inc/functions.php:10 deprecated-function mysql_real_escape_string",
      "inc/functions.php:11 deprecated-function mysql_fetch_assoc",
      "inc/functions.php:12 query-in-loop get_product",
      "login.php:3 deprecated-function mysql_real_escape_string",
      "login.php:5 deprecated-function mysql_query",
      "login.php:6 deprecated-function mysql_num_rows",
      "login.php:9 xss",
      "product.php:4 deprecated-function mysql_query",
      "product.php:4 sql-injection",
      "product.php:5 deprecated-function mysql_fetch_assoc",
      "product.php:8 xss",
    ]);
  });

  it("строит ожидаемый граф с местом в коде для каждого ребра", () => {
    const edges = result.edges.map((e) => `${e.kind} ${e.source} -> ${e.target} @${e.path}:${e.startLine}`).sort();
    expect(edges).toEqual(
      [
        "defines file:inc/functions.php -> function:inc/functions.php#get_product @inc/functions.php:2",
        "defines file:inc/functions.php -> function:inc/functions.php#cart_items @inc/functions.php:8",
        "includes file:index.php -> file:inc/config.php @index.php:2",
        "includes file:index.php -> file:inc/functions.php @index.php:3",
        "includes file:index.php -> file:js/app.js @index.php:7",
        "includes file:product.php -> file:inc/config.php @product.php:2",
        "includes file:cart.php -> file:inc/config.php @cart.php:2",
        "includes file:cart.php -> file:inc/functions.php @cart.php:3",
        "includes file:login.php -> file:inc/config.php @login.php:2",
        "calls file:index.php -> function:inc/functions.php#cart_items @index.php:4",
        "calls function:inc/functions.php#cart_items -> function:inc/functions.php#get_product @inc/functions.php:12",
        "calls file:cart.php -> function:inc/functions.php#cart_items @cart.php:7",
        "reads_table function:inc/functions.php#get_product -> table:products @inc/functions.php:4",
        "reads_table function:inc/functions.php#cart_items -> table:cart @inc/functions.php:10",
        "reads_table file:product.php -> table:products @product.php:4",
        "reads_table file:login.php -> table:users @login.php:5",
        "writes_table file:cart.php -> table:cart @cart.php:5",
        "requests file:index.php -> file:product.php @index.php:9",
        "requests file:index.php -> file:cart.php @index.php:14",
        "requests file:js/app.js -> endpoint:api/search.php @js/app.js:3",
        "submits file:index.php -> file:login.php @index.php:10",
      ].sort(),
    );
  });

  it("узлы: файлы, функции, таблицы, внешний эндпоинт", () => {
    const keys = result.nodes.map((n) => n.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "file:index.php",
        "function:inc/functions.php#get_product",
        "table:products",
        "table:cart",
        "table:users",
        "endpoint:api/search.php",
      ]),
    );
    expect(result.nodes.find((n) => n.key === "function:inc/functions.php#cart_items")).toMatchObject({ startLine: 8, endLine: 16 });
  });

  it("сводка по файлам: язык и число строк", () => {
    expect(result.files.find((f) => f.path === "product.php")).toEqual({ path: "product.php", language: "php", lineCount: 8, parseErrors: 0 });
    expect(result.files.find((f) => f.path === "js/app.js")).toMatchObject({ language: "javascript", lineCount: 5 });
  });
});
