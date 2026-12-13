import { z } from "zod";

export class EnvValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Неверная конфигурация окружения:\n${issues.map((issue) => `  - ${issue}`).join("\n")}`);
    this.name = "EnvValidationError";
    this.issues = issues;
  }
}

/**
 * Проверяет переменные окружения по схеме. Если обязательной переменной нет или значение неверное,
 * бросает EnvValidationError со списком всех проблем сразу: процесс должен упасть при старте.
 */
export function parseEnv<Schema extends z.ZodType>(
  schema: Schema,
  source: Record<string, string | undefined>,
): z.infer<Schema> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const issues = result.error.issues.map((issue) => {
    const name = issue.path.join(".") || "(корень)";
    return `${name}: ${issue.message}`;
  });
  throw new EnvValidationError(issues);
}

/** Список через запятую → массив непустых строк. */
export const commaSeparated = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  );

export const logLevelSchema = z.enum(["fatal", "error", "warn", "info", "debug", "trace"]);

export const postgresUrlSchema = z
  .string()
  .url()
  .refine((value) => value.startsWith("postgres://") || value.startsWith("postgresql://"), {
    message: "должен начинаться с postgres:// или postgresql://",
  });
