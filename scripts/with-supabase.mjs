// Запускает команду с параметрами локального Supabase в окружении (поднимает его, если нужно).
// Пример: node scripts/with-supabase.mjs vitest run --project integration
import { spawn } from "node:child_process";
import { ensureSupabaseStarted } from "./supabase-env.mjs";

const [command, ...args] = process.argv.slice(2);
if (!command) {
  process.stderr.write("Использование: node scripts/with-supabase.mjs <команда> [аргументы...]\n");
  process.exit(2);
}

let supabaseEnv;
try {
  supabaseEnv = ensureSupabaseStarted();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

const child = spawn(command, args, {
  stdio: "inherit",
  env: {
    ...process.env,
    TEST_DATABASE_URL: supabaseEnv.dbUrl,
    TEST_SUPABASE_URL: supabaseEnv.apiUrl,
    TEST_SUPABASE_ANON_KEY: supabaseEnv.anonKey,
    ...(supabaseEnv.serviceRoleKey ? { TEST_SUPABASE_SERVICE_ROLE_KEY: supabaseEnv.serviceRoleKey } : {}),
    VITE_SUPABASE_URL: supabaseEnv.apiUrl,
    VITE_SUPABASE_ANON_KEY: supabaseEnv.anonKey,
    VITE_API_URL: process.env.VITE_API_URL ?? "http://127.0.0.1:3001",
  },
});
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
