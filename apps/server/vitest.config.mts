import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    name: "server",
    environment: "node",
    pool: "vmThreads",
    include: ["src/**/*.{test,spec}.ts", "prisma/*.{test,spec}.ts"],
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/ticket_booking_test",
      APP_URL: "http://localhost:3000",
      TICKET_QR_SECRET: "test-ticket-qr-secret-1234567890",
    },
  },
});
