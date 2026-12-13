import { randomUUID } from "node:crypto";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type CryptoKey } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { AppError } from "@exhumator/shared";
import { createJwtVerifier, type JwtVerifier } from "./auth";

const ISSUER = "http://127.0.0.1:54321/auth/v1";
const AUDIENCE = "authenticated";

let privateKey: CryptoKey;
let otherPrivateKey: CryptoKey;
let verify: JwtVerifier;

beforeAll(async () => {
  const pair = await generateKeyPair("ES256");
  privateKey = pair.privateKey;
  otherPrivateKey = (await generateKeyPair("ES256")).privateKey;
  const jwk = { ...(await exportJWK(pair.publicKey)), kid: "test-key", alg: "ES256" };
  verify = createJwtVerifier({ keys: createLocalJWKSet({ keys: [jwk] }), issuer: ISSUER, audience: AUDIENCE });
});

interface TokenOptions {
  key?: CryptoKey;
  issuer?: string;
  audience?: string;
  expiresIn?: string | number;
  claims?: Record<string, unknown>;
}

function token({ key = privateKey, issuer = ISSUER, audience = AUDIENCE, expiresIn = "1h", claims = {} }: TokenOptions = {}) {
  return new SignJWT({ role: "authenticated", email: "user@example.com", ...claims })
    .setProtectedHeader({ alg: "ES256", kid: "test-key" })
    .setSubject(String(claims.sub ?? randomUUID()))
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(key);
}

async function expectUnauthorized(promise: Promise<unknown>, message?: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).code).toBe("unauthorized");
  if (message) expect((error as AppError).message).toBe(message);
}

describe("createJwtVerifier", () => {
  it("принимает корректный токен и возвращает пользователя", async () => {
    const sub = randomUUID();
    await expect(verify(await token({ claims: { sub } }))).resolves.toEqual({ id: sub, email: "user@example.com" });
  });

  it("отклоняет просроченный токен", async () => {
    await expectUnauthorized(verify(await token({ expiresIn: Math.floor(Date.now() / 1000) - 60 })), "Срок действия токена истёк");
  });

  it("отклоняет токен, подписанный чужим ключом", async () => {
    await expectUnauthorized(verify(await token({ key: otherPrivateKey })));
  });

  it("отклоняет токен другого issuer", async () => {
    await expectUnauthorized(verify(await token({ issuer: "https://evil.example.com/auth/v1" })));
  });

  it("отклоняет токен с другим audience", async () => {
    await expectUnauthorized(verify(await token({ audience: "anon" })));
  });

  it("отклоняет токен роли anon (ключ API, а не вход пользователя)", async () => {
    await expectUnauthorized(verify(await token({ claims: { role: "anon" } })), "Токен не принадлежит вошедшему пользователю");
  });

  it("отклоняет токен с sub не в формате UUID", async () => {
    await expectUnauthorized(verify(await token({ claims: { sub: "admin" } })));
  });

  it("отклоняет симметричную подпись HS256, даже с известным секретом", async () => {
    const hs = await new SignJWT({ role: "authenticated" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(randomUUID())
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode("super-secret-jwt-token-with-at-least-32-characters-long"));
    await expectUnauthorized(verify(hs));
  });

  it("отклоняет мусор вместо токена", async () => {
    await expectUnauthorized(verify("not-a-jwt"));
  });
});
