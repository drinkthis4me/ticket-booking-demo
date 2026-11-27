import type { PrismaClient } from "@/generated/prisma/client";
import { PasswordHasher } from "@nestjs/authentication";

const ADMIN_EMAIL = "admin@test.org";
const ADMIN_PASSWORD = "password";
const ADMIN_NAME = "Admin";

export async function seedAdminAccount(prisma: PrismaClient): Promise<void> {
  const passwordHash = await new PasswordHasher().hash(ADMIN_PASSWORD);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { emailVerified: true, passwordHash, role: ["customer", "admin"] },
    create: {
      email: ADMIN_EMAIL,
      emailVerified: true,
      passwordHash,
      role: ["customer", "admin"],
      name: ADMIN_NAME,
    },
  });

  console.log(`Seeded admin user: ${admin.email} (id: ${admin.id})`);
}
