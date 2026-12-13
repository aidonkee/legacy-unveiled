import { describe, expect, it } from "vitest";
import type { RuleId } from "../types";
import { analyzePhpFile } from "./analyze";

function rules(code: string, rule: RuleId) {
  return analyzePhpFile("test.php", code).issues.filter((issue) => issue.ruleId === rule);
}

describe("sql-injection", () => {
  it("ввод из $_GET напрямую в mysql_query", () => {
    const found = rules(`<?php\n$id = $_GET['id'];\n$r = mysql_query("SELECT * FROM users WHERE id = $id");`, "sql-injection");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ startLine: 3, endLine: 3, severity: "critical", evidence: { source: "$_GET['id']", sink: "mysql_query" } });
  });

  it("конкатенация с $_POST в mysqli_query (второй аргумент)", () => {
    const code = `<?php\n$sql = "DELETE FROM orders WHERE id = " . $_POST["order"];\nmysqli_query($link, $sql);`;
    expect(rules(code, "sql-injection")).toHaveLength(1);
  });

  it("распространение через переменные, .= и trim()", () => {
    const code = `<?php\n$name = trim($_REQUEST['name']);\n$q = "SELECT * FROM t WHERE 1";\n$q .= " AND name = '" . $name . "'";\n$db->query($q);`;
    expect(rules(code, "sql-injection")).toMatchObject([{ startLine: 5, evidence: { sink: "->query()" } }]);
  });

  it("$_COOKIE и метод exec у PDO", () => {
    expect(rules(`<?php\n$pdo->exec("UPDATE s SET v = '" . $_COOKIE['v'] . "'");`, "sql-injection")).toHaveLength(1);
  });

  it("молчит при intval, (int) и экранировании", () => {
    const code = `<?php
$id = intval($_GET['id']);
mysql_query("SELECT * FROM users WHERE id = $id");
$n = (int) $_POST['n'];
mysqli_query($c, "SELECT * FROM t WHERE n = " . $n);
$s = mysqli_real_escape_string($c, $_POST['s']);
mysqli_query($c, "SELECT * FROM t WHERE s = '$s'");
$e = $db->real_escape_string($_GET['e']);
$db->query("SELECT * FROM t WHERE e = '$e'");`;
    expect(rules(code, "sql-injection")).toEqual([]);
  });

  it("молчит на подготовленных запросах с параметрами", () => {
    const code = `<?php\n$st = $pdo->prepare("SELECT * FROM users WHERE id = ?");\n$st->execute([$_GET['id']]);`;
    expect(rules(code, "sql-injection")).toEqual([]);
  });

  it("htmlspecialchars не защищает от SQL-инъекции", () => {
    const code = `<?php\n$x = htmlspecialchars($_GET['x']);\nmysql_query("SELECT * FROM t WHERE x = '$x'");`;
    expect(rules(code, "sql-injection")).toHaveLength(1);
  });

  it("переменные функции не смешиваются с глобальной областью", () => {
    const code = `<?php\n$id = $_GET['id'];\nfunction load($id) {\n  return mysql_query("SELECT * FROM t WHERE id = $id");\n}`;
    expect(rules(code, "sql-injection")).toEqual([]);
  });
});

describe("xss", () => {
  it("echo данных из $_GET", () => {
    const found = rules(`<?php\necho "Hello, " . $_GET['name'];`, "xss");
    expect(found).toMatchObject([{ startLine: 2, severity: "high", evidence: { sink: "echo" } }]);
  });

  it("короткий тег <?= с переменной из $_POST", () => {
    const code = `<?php $q = $_POST['q']; ?>\n<p>You searched: <?= $q ?></p>`;
    expect(rules(code, "xss")).toMatchObject([{ startLine: 2, evidence: { sink: "<?=" } }]);
  });

  it("$_SERVER['PHP_SELF'] в action формы", () => {
    expect(rules(`<form action="<?php echo $_SERVER['PHP_SELF']; ?>">`, "xss")).toHaveLength(1);
  });

  it("print из $_REQUEST", () => {
    expect(rules(`<?php\nprint $_REQUEST['m'];`, "xss")).toHaveLength(1);
  });

  it("молчит при htmlspecialchars, intval и безопасных ключах $_SERVER", () => {
    const code = `<?php
echo htmlspecialchars($_GET['name'], ENT_QUOTES);
echo intval($_GET['page']);
echo $_SERVER['SERVER_NAME'];
$safe = htmlentities($_POST['x']);
echo "<b>$safe</b>";`;
    expect(rules(code, "xss")).toEqual([]);
  });

  it("экранирование для SQL не защищает HTML", () => {
    expect(rules(`<?php\necho mysql_real_escape_string($_GET['x']);`, "xss")).toHaveLength(1);
  });
});

describe("deprecated-function", () => {
  it("mysql_*, ereg, split, each, create_function", () => {
    const code = `<?php
mysql_connect("h", "u", "");
if (ereg("^a", $s)) {}
$p = split(",", $s);
while (list($k, $v) = each($arr)) {}
$f = create_function('$a', 'return $a;');`;
    const found = rules(code, "deprecated-function").map((i) => [i.evidence?.function, i.startLine]);
    expect(found).toEqual([
      ["mysql_connect", 2],
      ["ereg", 3],
      ["split", 4],
      ["each", 5],
      ["create_function", 6],
    ]);
  });

  it("молчит на современных функциях и одноимённых методах", () => {
    expect(rules(`<?php\n$p = explode(",", $s);\npreg_match('/a/', $s);\n$obj->split();`, "deprecated-function")).toEqual([]);
  });
});

describe("eval, extract, register_globals, error_reporting", () => {
  it("eval", () => {
    expect(rules(`<?php\neval($code);`, "eval")).toMatchObject([{ startLine: 2 }]);
  });

  it("extract($_POST) опаснее, чем extract($row)", () => {
    const found = rules(`<?php\nextract($_POST);\nextract($row);`, "extract");
    expect(found.map((i) => i.severity)).toEqual(["high", "medium"]);
  });

  it("register_globals", () => {
    expect(rules(`<?php\nif (ini_get('register_globals')) {}\nimport_request_variables("gp");`, "register-globals")).toHaveLength(2);
  });

  it("error_reporting(0), но не error_reporting(E_ALL)", () => {
    expect(rules(`<?php\nerror_reporting(0);\nerror_reporting(E_ALL);`, "errors-suppressed")).toMatchObject([{ startLine: 2 }]);
  });
});

describe("hardcoded-credentials", () => {
  it("пароль в переменной, константе, define, массиве и mysql_connect", () => {
    const code = `<?php
$db_pass = "s3cr3t!";
define('DB_PASSWORD', 'hunter22');
const API_KEY = 'abc123def';
$config = array('password' => 'qwerty123');
$link = mysqli_connect('localhost', 'root', 'rootpw');`;
    expect(rules(code, "hardcoded-credentials").map((i) => i.startLine)).toEqual([2, 3, 4, 5, 6]);
  });

  it("молчит на пустом пароле, пароле из окружения и вводе пользователя", () => {
    const code = `<?php
$db_pass = "";
$password = getenv('DB_PASSWORD');
$password = $_POST['password'];
$passwordHash = password_hash($p, PASSWORD_DEFAULT);
$link = mysqli_connect('localhost', 'root', $password);`;
    expect(rules(code, "hardcoded-credentials")).toEqual([]);
  });
});

describe("query-in-loop", () => {
  it("запрос внутри foreach и while", () => {
    const code = `<?php
foreach ($ids as $id) {
  $r = mysqli_query($c, "SELECT * FROM items WHERE id = " . (int)$id);
}
while ($row = mysql_fetch_assoc($res)) {
  $db->query("UPDATE stats SET hits = hits + 1");
}`;
    expect(rules(code, "query-in-loop").map((i) => i.startLine)).toEqual([3, 6]);
  });

  it("молчит, когда запрос служит источником foreach или выполняется до цикла", () => {
    const code = `<?php
$res = mysql_query("SELECT * FROM t");
foreach ($pdo->query("SELECT * FROM items") as $row) {
  echo htmlspecialchars($row['name']);
}`;
    expect(rules(code, "query-in-loop")).toEqual([]);
  });
});

describe("символы, include и SQL", () => {
  it("функции, классы, методы с диапазонами строк", () => {
    const facts = analyzePhpFile("lib/cart.php", `<?php\nfunction total($items) {\n  return 1;\n}\nclass Cart {\n  public function add($x) {}\n}`);
    expect(facts.functions).toEqual([{ key: "function:lib/cart.php#total", name: "total", startLine: 2, endLine: 4 }]);
    expect(facts.classes).toMatchObject([{ name: "Cart", startLine: 5, endLine: 7, methods: [{ key: "method:lib/cart.php#Cart::add", startLine: 6 }] }]);
  });

  it("include с литералом, __DIR__, dirname(__FILE__) и динамический", () => {
    const facts = analyzePhpFile(
      "a/index.php",
      `<?php\ninclude "db.php";\nrequire_once __DIR__ . '/lib/x.php';\nrequire(dirname(__FILE__) . "/y.php");\ninclude $page . ".php";`,
    );
    expect(facts.includes.map(({ target, relativeToFile, line }) => ({ target, relativeToFile, line }))).toEqual([
      { target: "db.php", relativeToFile: false, line: 2 },
      { target: "/lib/x.php", relativeToFile: true, line: 3 },
      { target: "/y.php", relativeToFile: true, line: 4 },
      { target: null, relativeToFile: false, line: 5 },
    ]);
  });

  it("SQL из строк, интерполяции и конкатенации с таблицами", () => {
    const facts = analyzePhpFile(
      "q.php",
      `<?php\n$a = "SELECT u.name FROM users u JOIN orders o ON o.user_id = u.id WHERE u.id = $id";\n$b = 'INSERT INTO audit_log (msg) VALUES (\\'' . $m . '\\')';\n$c = "UPDATE products SET stock = stock - 1 WHERE id = " . $pid;`,
    );
    expect(facts.queries.map(({ reads, writes, dynamic, startLine }) => ({ reads, writes, dynamic, startLine }))).toEqual([
      { reads: ["orders", "users"], writes: [], dynamic: true, startLine: 2 },
      { reads: [], writes: ["audit_log"], dynamic: true, startLine: 3 },
      { reads: [], writes: ["products"], dynamic: true, startLine: 4 },
    ]);
  });

  it("синтаксическая ошибка не роняет анализ", () => {
    const facts = analyzePhpFile("broken.php", `<?php\nfunction ok() {}\n$x = ;\necho $_GET['a'];`);
    expect(facts.parseErrors).toBeGreaterThan(0);
    expect(facts.functions.map((f) => f.name)).toEqual(["ok"]);
  });
});
