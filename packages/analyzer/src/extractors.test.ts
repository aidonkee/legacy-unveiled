import { describe, expect, it } from "vitest";
import { analyzeHtml } from "./html";
import { analyzeJavaScript } from "./js";
import { detectLanguage, resolveReference } from "./language";
import { extractTables, looksLikeSql } from "./sql";

describe("analyzeJavaScript", () => {
  it("находит jQuery AJAX, fetch и XMLHttpRequest с методом и строкой", () => {
    const code = [
      `$.ajax({ url: "api/a.php", type: "post" });`,
      `jQuery.get("b.php?x=1", cb);`,
      `$.ajax("c.php", { method: "PUT" });`,
      "fetch(`/d.php`, { method: 'delete' });",
      `xhr.open("GET", "e.php?id=" + id);`,
      `$("#box").load("f.php #part");`,
      `$.post(url);`,
    ].join("\n");
    expect(analyzeJavaScript(code).requests.map(({ url, method, line }) => [url, method, line])).toEqual([
      ["api/a.php", "POST", 1],
      ["b.php?x=1", "GET", 2],
      ["c.php", "PUT", 3],
      ["/d.php", "DELETE", 4],
      ["e.php?id=", "GET", 5],
      ["f.php", "GET", 6],
    ]);
  });

  it("не падает на синтаксической ошибке", () => {
    const facts = analyzeJavaScript(`$.get("ok.php");\nfunction (`);
    expect(facts.parseErrors).toBeGreaterThan(0);
  });
});

describe("analyzeHtml", () => {
  it("формы, ссылки на страницы, скрипты и AJAX во встроенном скрипте со сдвигом строк", () => {
    const html = `<form action="save.php" method="post">\n</form>\n<a href="list.php">x</a><a href="https://example.com">y</a>\n<script src="app.js"></script>\n<script>\n  $.get("data.php");\n</script>`;
    const facts = analyzeHtml(html, 10);
    expect(facts.forms).toEqual([{ action: "save.php", method: "POST", line: 10, endLine: 11 }]);
    expect(facts.links).toEqual([{ href: "list.php", line: 12 }]);
    expect(facts.scripts).toEqual([{ src: "app.js", line: 13 }]);
    expect(facts.requests.map((r) => [r.url, r.line])).toEqual([["data.php", 15]]);
  });
});

describe("extractTables", () => {
  it("парсер MySQL: чтение и запись", () => {
    expect(extractTables("INSERT INTO orders (a) SELECT a FROM cart WHERE x = 1")).toEqual({
      reads: ["cart"],
      writes: ["orders"],
      confidence: "high",
    });
  });

  it("шаблон, когда парсер не справился, с пометкой low", () => {
    expect(extractTables("UPDATE `users` SET name = __dyn__ __dyn__ WHERE id IN (SELECT id FROM banned)")).toEqual({
      reads: ["banned"],
      writes: ["users"],
      confidence: "low",
    });
  });

  it("распознаёт SQL и не путает его с обычным текстом", () => {
    for (const sql of [
      "select * from t",
      "SELECT u.name, o.id FROM users u JOIN orders o",
      "SELECT COUNT(*) FROM t",
      "SELECT name FROM users",
      "INSERT INTO log (a) VALUES (1)",
      "UPDATE `users` SET a = 1",
      "DELETE FROM sessions WHERE x",
    ]) {
      expect(looksLikeSql(sql), sql).toBe(true);
    }
    for (const prose of ["Select your product from the list", "Update available", "Delete your account", "Insert coin"]) {
      expect(looksLikeSql(prose), prose).toBe(false);
    }
  });
});

describe("пути", () => {
  it("относительные, от корня, с query и выходом за корень", () => {
    expect(resolveReference("a/b/page.php", "../c.php?x=1")).toBe("a/c.php");
    expect(resolveReference("a/page.php", "/root.php")).toBe("root.php");
    expect(resolveReference("page.php", "../../etc/passwd")).toBeNull();
    expect(resolveReference("page.php", "https://example.com/x.php")).toBeNull();
    expect(resolveReference("page.php", "mailto:a@b.c")).toBeNull();
  });

  it("язык по расширению", () => {
    expect(["a.PHP", "b.inc", "c.js", "d.htm", "e.sql", "README"].map(detectLanguage)).toEqual(["php", "php", "javascript", "html", "sql", "other"]);
  });
});
