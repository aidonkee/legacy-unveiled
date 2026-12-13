// Поднимает всё окружение разработки: локальный Supabase, API, воркер и фронтенд.
import { spawn } from "node:child_process";
import { ensureSupabaseStarted } from "./supabase-env.mjs";

const WEB_ORIGINS = "http://127.0.0.1:8080,http://localhost:8080";
const API_URL = "http://127.0.0.1:3001";

let supabaseEnv;
try {
  supabaseEnv = ensureSupabaseStarted();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

const apps = [
  {
    name: "api",
    color: 36,
    env: { DATABASE_URL: supabaseEnv.dbUrl, CORS_ORIGINS: WEB_ORIGINS },
  },
  {
    name: "worker",
    color: 33,
    env: { DATABASE_URL: supabaseEnv.dbUrl },
  },
  {
    name: "web",
    color: 35,
    env: {
      VITE_SUPABASE_URL: supabaseEnv.apiUrl,
      VITE_SUPABASE_ANON_KEY: supabaseEnv.anonKey,
      VITE_API_URL: API_URL,
    },
  },
];

const children = [];
let exiting = false;

function prefixLines(name, color, stream, target) {
  let buffer = "";
  stream.setEncoding("utf8");
  stream.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) target.write(`\u001b[${color}m[${name}]\u001b[0m ${line}\n`);
  });
}

function stopAll(code) {
  if (exiting) return;
  exiting = true;
  for (const child of children) {
    if (child.exitCode !== null || child.pid === undefined) continue;
    try {
      // npm запускает приложение через вложенные процессы: останавливаем всю группу.
      process.kill(-child.pid, "SIGTERM");
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
  setTimeout(() => process.exit(code), 1_000).unref();
}

for (const app of apps) {
  const child = spawn("npm", ["run", "dev", "-w", `@exhumator/${app.name}`], {
    env: { ...process.env, NODE_ENV: "development", ...app.env },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  prefixLines(app.name, app.color, child.stdout, process.stdout);
  prefixLines(app.name, app.color, child.stderr, process.stderr);
  child.on("exit", (code, signal) => {
    if (exiting) return;
    process.stderr.write(`[${app.name}] завершился (код ${code ?? "нет"}, сигнал ${signal ?? "нет"}), останавливаю остальные\n`);
    stopAll(code ?? 1);
  });
  children.push(child);
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));
