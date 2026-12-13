import { z } from "zod";
import { parseEnv } from "@exhumator/shared";

const webEnvSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(20, "ключ слишком короткий"),
  VITE_API_URL: z.url(),
});

export type WebConfig = z.infer<typeof webEnvSchema>;

/** Проверяет переменные VITE_* при старте. Бросает EnvValidationError со списком проблем. */
export function loadWebConfig(source: Record<string, unknown>): WebConfig {
  const strings: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(source)) {
    if (typeof value === "string") strings[key] = value;
  }
  return parseEnv(webEnvSchema, strings);
}
