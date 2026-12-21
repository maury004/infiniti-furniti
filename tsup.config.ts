import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["server/index.ts"],
  format: ["esm"],
  outDir: "server/dist",
  target: "node22",
  platform: "node",
  noExternal: ["hono", "@hono/node-server", "zod"],
  clean: true,
  sourcemap: false,
  splitting: false,
});
