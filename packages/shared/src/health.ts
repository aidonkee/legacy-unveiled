import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  checks: z.object({
    database: z.object({
      status: z.enum(["ok", "error"]),
      latencyMs: z.number().nonnegative().optional(),
      message: z.string().optional(),
    }),
  }),
  version: z.string(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
