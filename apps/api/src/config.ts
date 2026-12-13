import { z } from "zod";
import { commaSeparated, logLevelSchema, parseEnv, postgresUrlSchema } from "@exhumator/shared";

const originSchema = z.url().refine((value) => new URL(value).origin === value, {
  message: "origin указывается без пути и завершающего слэша, например https://app.example.com",
});

export const apiEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_HOST: z.string().min(1).default("127.0.0.1"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_URL: postgresUrlSchema,
  SUPABASE_URL: z.url().refine((value) => !value.endsWith("/"), { message: "без слэша в конце" }),
  CORS_ORIGINS: commaSeparated.pipe(z.array(originSchema).min(1, "нужен хотя бы один origin")),
  LOG_LEVEL: logLevelSchema.default("info"),
  API_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(300),
  API_BODY_LIMIT: z.string().regex(/^\d+(kb|mb)$/, "формат: число и kb или mb, например 1mb").default("1mb"),
  API_TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
});

export type ApiConfig = z.infer<typeof apiEnvSchema>;

export function loadApiConfig(source: Record<string, string | undefined> = process.env): ApiConfig {
  return parseEnv(apiEnvSchema, source);
}
