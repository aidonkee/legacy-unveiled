import { parseFragment } from "parse5";
import { analyzeJavaScript, type HttpRequestRef } from "./js";

export interface HtmlForm {
  action: string;
  method: string;
  line: number;
  endLine: number;
}

export interface HtmlFacts {
  forms: HtmlForm[];
  links: { href: string; line: number }[];
  scripts: { src: string; line: number }[];
  requests: HttpRequestRef[];
}

interface Parse5Node {
  nodeName: string;
  attrs?: { name: string; value: string }[];
  childNodes?: Parse5Node[];
  content?: Parse5Node;
  value?: string;
  sourceCodeLocation?: { startLine: number; endLine: number } | null;
}

function attr(node: Parse5Node, name: string): string | null {
  return node.attrs?.find((a) => a.name === name)?.value ?? null;
}

const LOCAL_PAGE = /\.(php\d?|phtml|html?)(\?|#|$)/i;

/** Формы, ссылки на страницы проекта, подключённые и встроенные скрипты. lineOffset: строка, с которой начинается фрагмент. */
export function analyzeHtml(html: string, lineOffset = 1): HtmlFacts {
  const facts: HtmlFacts = { forms: [], links: [], scripts: [], requests: [] };
  const root = parseFragment(html, { sourceCodeLocationInfo: true }) as unknown as Parse5Node;
  const shift = lineOffset - 1;
  const stack: Parse5Node[] = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!node) break;
    const location = node.sourceCodeLocation;
    const line = (location?.startLine ?? 1) + shift;
    if (node.nodeName === "form") {
      facts.forms.push({
        action: attr(node, "action") ?? "",
        method: (attr(node, "method") ?? "GET").toUpperCase(),
        line,
        endLine: (location?.endLine ?? location?.startLine ?? 1) + shift,
      });
    } else if (node.nodeName === "a") {
      const href = attr(node, "href");
      if (href && LOCAL_PAGE.test(href)) facts.links.push({ href, line });
    } else if (node.nodeName === "script") {
      const src = attr(node, "src");
      if (src) facts.scripts.push({ src, line });
      const text = (node.childNodes ?? []).map((c) => c.value ?? "").join("");
      if (text.trim() !== "") {
        const textLine = node.childNodes?.[0]?.sourceCodeLocation?.startLine ?? location?.startLine ?? 1;
        facts.requests.push(...analyzeJavaScript(text, textLine - 1 + shift).requests);
      }
    }
    for (const c of node.childNodes ?? []) stack.push(c);
    if (node.content) stack.push(node.content);
  }
  facts.forms.sort((a, b) => a.line - b.line);
  facts.links.sort((a, b) => a.line - b.line);
  return facts;
}
