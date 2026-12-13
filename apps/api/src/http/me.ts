import { Router } from "express";
import { AppError, type MeResponse } from "@exhumator/shared";
import { currentUser, requireAuth, type JwtVerifier } from "../auth";
import type { Database } from "../db";

interface ProfileRow {
  github_login: string | null;
  display_name: string | null;
  avatar_url: string | null;
  balance: string;
}

export function meRouter(db: Pick<Database, "withUser">, verifyToken: JwtVerifier): Router {
  const router = Router();

  router.get("/me", requireAuth(verifyToken), async (req, res) => {
    const user = currentUser(req);
    const row = await db.withUser(user.id, async (client) => {
      const { rows } = await client.query<ProfileRow>(
        `select p.github_login, p.display_name, p.avatar_url,
                coalesce((select sum(l.amount) from public.credit_ledger l where l.user_id = p.id), 0)::text as balance
           from public.profiles p
          where p.id = $1`,
        [user.id],
      );
      return rows[0];
    });
    if (!row) throw new AppError("not_found", "Профиль пользователя не найден");
    const body: MeResponse = {
      id: user.id,
      email: user.email,
      githubLogin: row.github_login,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      credits: { balance: Number(row.balance) },
    };
    res.json(body);
  });

  return router;
}
