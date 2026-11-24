import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    name: "server",
    environment: "node",
    include: ["src/**/*.{test,spec}.ts", "prisma/*.{test,spec}.ts"],
  },
});
