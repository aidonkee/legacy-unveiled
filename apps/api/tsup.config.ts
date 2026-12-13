import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm"],
  platform: "node",
  target: "node22",
  sourcemap: true,
  clean: true,
  // Внутренние пакеты монорепозитория поставляются исходниками и включаются в сборку.
  noExternal: [/^@exhumator\//],
});
