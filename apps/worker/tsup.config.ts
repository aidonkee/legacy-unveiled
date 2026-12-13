import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/main.ts"],
  format: ["esm"],
  platform: "node",
  target: "node22",
  sourcemap: true,
  clean: true,
  // Внутренние пакеты монорепозитория поставляются исходниками и включаются в сборку.
  noExternal: [/^@exhumator\//],
});
