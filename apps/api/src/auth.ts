import { createRemoteJWKSet, errors as joseErrors, jwtVerify, type JWTVerifyGetKey } from "jose";
import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "@exhumator/shared";

export interface AuthUser {
  id: string;
  email: string | null;
}

declare module "express-serve-static-core" {
  interface Request {
    /** Пользователь из проверенного JWT. Есть только после requireAuth. */
    user?: AuthUser;
  }
}

const claimsSchema = z.object({
  sub: z.uuid(),
  role: z.literal("authenticated"),
  email: z.string().optional(),
});

export interface JwtVerifierOptions {
  /** Набор ключей Supabase Auth (JWKS). В проде: удалённый, в тестах: локальный. */
  keys: JWTVerifyGetKey;
  issuer: string;
  audience: string;
}

export type JwtVerifier = (token: string) => Promise<AuthUser>;

/**
 * Проверяет access token Supabase: подпись по JWKS (только асимметричные алгоритмы), issuer, audience, срок действия,
 * роль authenticated. Любая проблема даёт AppError unauthorized.
 */
export function createJwtVerifier({ keys, issuer, audience }: JwtVerifierOptions): JwtVerifier {
  return async (token) => {
    let payload: unknown;
    try {
      ({ payload } = await jwtVerify(token, keys, {
        issuer,
        audience,
        algorithms: ["ES256", "RS256", "EdDSA"],
        requiredClaims: ["exp", "sub"],
      }));
    } catch (error) {
      if (error instanceof joseErrors.JOSEError) {
        const reason = error instanceof joseErrors.JWTExpired ? "Срок действия токена истёк" : "Недействительный токен";
        throw new AppError("unauthorized", reason);
      }
      throw error;
    }
    const claims = claimsSchema.safeParse(payload);
    if (!claims.success) throw new AppError("unauthorized", "Токен не принадлежит вошедшему пользователю");
    return { id: claims.data.sub, email: claims.data.email ?? null };
  };
}

export function supabaseJwtVerifier(supabaseUrl: string): JwtVerifier {
  const issuer = `${supabaseUrl.replace(/\/$/, "")}/auth/v1`;
  return createJwtVerifier({
    keys: createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`), { cacheMaxAge: 10 * 60_000 }),
    issuer,
    audience: "authenticated",
  });
}

const BEARER = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;

export function requireAuth(verify: JwtVerifier): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    const match = header ? BEARER.exec(header) : null;
    if (!match?.[1]) {
      next(new AppError("unauthorized", "Нужен заголовок Authorization: Bearer <access token>"));
      return;
    }
    verify(match[1]).then(
      (user) => {
        req.user = user;
        next();
      },
      (error: unknown) => next(error),
    );
  };
}

/** Пользователь запроса. Использовать только в обработчиках за requireAuth. */
export function currentUser(req: { user?: AuthUser }): AuthUser {
  if (!req.user) throw new AppError("unauthorized", "Пользователь не определён");
  return req.user;
}
