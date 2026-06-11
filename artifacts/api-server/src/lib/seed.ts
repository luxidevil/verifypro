import bcrypt from "bcrypt";
import { db, usersTable, servicesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@verifypro.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin123";
const ADMIN_NAME = process.env.ADMIN_NAME ?? "VerifyPro Admin";

const INITIAL_SERVICES = [
  {
    name: "Student Verification",
    description:
      "Verify your student status with your university email. Instant approval for eligible institutions worldwide.",
    creditCost: 500,
    isActive: true,
  },
  {
    name: "Professional License Check",
    description:
      "Verify professional licenses and certifications across 200+ industries globally.",
    creditCost: 1000,
    isActive: true,
  },
  {
    name: "Identity Verification",
    description:
      "Full KYC identity verification — government ID + selfie liveness check. Globally accepted.",
    creditCost: 750,
    isActive: true,
  },
  {
    name: "Employment Verification",
    description:
      "Verify current or past employment status with official HR confirmation.",
    creditCost: 800,
    isActive: true,
  },
];

export async function seed(): Promise<void> {
  try {
    // Seed admin user
    const existing = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, ADMIN_EMAIL))
      .limit(1);

    if (existing.length === 0) {
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
      await db.insert(usersTable).values({
        email: ADMIN_EMAIL,
        passwordHash,
        name: ADMIN_NAME,
        credits: 9999999,
        isAdmin: true,
      });
      logger.info({ email: ADMIN_EMAIL }, "Seeded admin account");
    }

    // Seed services
    const existingServices = await db.select().from(servicesTable).limit(1);
    if (existingServices.length === 0) {
      await db.insert(servicesTable).values(INITIAL_SERVICES);
      logger.info({ count: INITIAL_SERVICES.length }, "Seeded initial services");
    }
  } catch (err) {
    logger.error({ err }, "Seed failed");
  }
}
