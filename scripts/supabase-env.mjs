import { execFileSync } from "node:child_process";

/** Сервисы локального Supabase, которые не нужны для разработки. */
export const SUPABASE_EXCLUDED_SERVICES = "studio,imgproxy,logflare,vector,supavisor,edge-runtime,mailpit";

function supabase(args, options = {}) {
  return execFileSync("npx", ["--no-install", "supabase", ...args], { encoding: "utf8", ...options });
}

export function assertDockerRunning() {
  try {
    execFileSync("docker", ["info"], { stdio: "ignore" });
  } catch {
    throw new Error("Docker не запущен. Локальный Supabase работает в Docker: запустите Docker и повторите.");
  }
}

/** Возвращает параметры запущенного локального Supabase или null, если он не запущен. */
export function readSupabaseStatus() {
  let output;
  try {
    output = supabase(["status", "-o", "json"], { stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
  const start = output.indexOf("{");
  if (start === -1) return null;
  const status = JSON.parse(output.slice(start));
  const required = ["API_URL", "DB_URL", "ANON_KEY"];
  const missing = required.filter((key) => typeof status[key] !== "string" || status[key].length === 0);
  if (missing.length > 0) {
    throw new Error(`supabase status не вернул ${missing.join(", ")}`);
  }
  return {
    apiUrl: status.API_URL,
    dbUrl: status.DB_URL,
    anonKey: status.ANON_KEY,
    serviceRoleKey: typeof status.SERVICE_ROLE_KEY === "string" ? status.SERVICE_ROLE_KEY : undefined,
  };
}

export function ensureSupabaseStarted() {
  assertDockerRunning();
  const running = readSupabaseStatus();
  if (running) return running;
  process.stdout.write("Запуск локального Supabase (первый запуск скачивает образы и может занять несколько минут)...\n");
  supabase(["start", "-x", SUPABASE_EXCLUDED_SERVICES], { stdio: "inherit" });
  const started = readSupabaseStatus();
  if (!started) throw new Error("Supabase запущен, но supabase status не вернул параметры подключения");
  return started;
}
