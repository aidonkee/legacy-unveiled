import { z } from "zod";

export const meResponseSchema = z.object({
  id: z.uuid(),
  email: z.string().nullable(),
  githubLogin: z.string().nullable(),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  credits: z.object({
    balance: z.number().int(),
  }),
});
export type MeResponse = z.infer<typeof meResponseSchema>;
