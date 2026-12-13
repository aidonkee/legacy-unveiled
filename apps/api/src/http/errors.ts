import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError, type ApiErrorBody } from "@exhumator/shared";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError("not_found", `Маршрут ${req.method} ${req.path} не найден`));
};

function hasStringProp<K extends string>(value: unknown, key: K): value is Record<K, string> {
  return typeof value === "object" && value !== null && typeof (value as Record<string, unknown>)[key] === "string";
}

/** Приводит любую ошибку к AppError. Неизвестные ошибки становятся internal_error без раскрытия деталей. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) {
    return new AppError("validation_failed", "Данные запроса не прошли проверку", error.issues);
  }
  // Ошибки body-parser из Express.
  if (hasStringProp(error, "type")) {
    if (error.type === "entity.too.large") return new AppError("payload_too_large", "Тело запроса слишком большое");
    if (error.type === "entity.parse.failed") return new AppError("bad_request", "Тело запроса не является корректным JSON");
  }
  return new AppError("internal_error", "Внутренняя ошибка сервера");
}

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const appError = toAppError(error);
  if (appError.code === "internal_error") {
    req.log.error({ err: error }, "необработанная ошибка");
  } else {
    req.log.warn({ code: appError.code, message: appError.message }, "запрос завершился ошибкой");
  }
  const body: ApiErrorBody = {
    error: {
      code: appError.code,
      message: appError.message,
      requestId: String(req.id),
      ...(appError.details === undefined ? {} : { details: appError.details }),
    },
  };
  res.status(appError.status).json(body);
};
