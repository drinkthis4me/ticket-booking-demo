import type { PrismaClient } from "@/generated/prisma/client";
import { PasswordHasher } from "@nestjs/authentication";

/**
 * A pool of verified accounts for auth-state e2e tests. Each sign-in uses a
 * different account and a different forwarded IP, so tests never share the
 * API's per-account or per-IP throttling buckets.
 *
 * Keep the count and password in sync with
 * packages/playwright-web/tests/auth/helpers.ts.
 */
export const E2E_ACCOUNT_COUNT = 24;
export const E2E_ACCOUNT_PASSWORD = "tickets123";

export function e2eAccountEmail(index: number): string {
  return `e2e-${String(index + 1).padStart(2, "0")}@test.org`;
}

export async function seedE2eAccounts(prisma: PrismaClient): Promise<void> {
  const passwordHash = await new PasswordHasher().hash(E2E_ACCOUNT_PASSWORD);

  for (let index = 0; index < E2E_ACCOUNT_COUNT; index += 1) {
    const email = e2eAccountEmail(index);

    await prisma.user.upsert({
      where: { email },
      update: { emailVerified: true, passwordHash, role: ["customer", "admin"] },
      create: {
        email,
        emailVerified: true,
        passwordHash,
        role: ["customer", "admin"],
        name: `E2E ${index + 1}`,
      },
    });
  }

  console.log(`Seeded ${E2E_ACCOUNT_COUNT} verified e2e accounts (${e2eAccountEmail(0)} …)`);
}
