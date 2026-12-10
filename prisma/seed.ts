// prisma/seed.ts
// ──────────────────────────────────────────────
// Database Seed Script
// Creates default admin, subjects, session,
// and a sample student for testing
// Run once: npx prisma db seed
// ──────────────────────────────────────────────

// prisma/seed.ts
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { SUBJECT_CATALOGUE } from "../lib/subjects";
import { generateInitialStudentPassword, getPlaintextStudentPassword } from "../lib/auth";

// Subject catalogue lives in lib/subjects.ts (JSS, SSS 1, SSS 2–3 Art/Science)
async function seedAdmin() {
  console.log("Creating default admin user...");
  const adminEmail =
    process.env.SEED_ADMIN_EMAIL || "admin@thebenedictineacademyportal.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    console.log("   Skipped admin creation (SEED_ADMIN_PASSWORD env var not set)\n");
    return;
  }
  const hashedPassword = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Administrator",
      email: adminEmail,
      password: hashedPassword,
      role: Role.ADMIN,
    },
  });
  console.log("   Admin created\n");
}

async function seedSubjects() {
  console.log(`📚 Seeding subject catalogue (${SUBJECT_CATALOGUE.length})...`);
  for (const { name, level, stream } of SUBJECT_CATALOGUE) {
    const existing = await prisma.subject.findFirst({ where: { name, level, stream } });
    if (!existing) {
      await prisma.subject.create({ data: { name, level, stream } });
    }
  }
  console.log("   ✅ Subjects done\n");
}

async function seedSession() {
  console.log("📅 Creating academic session...");
  await prisma.academicSession.create({
    data: { year: "2024/2025", term: "FIRST", isActive: true } as any,
  });
  console.log("   ✅ Session: 2024/2025 - FIRST\n");
}

async function seedStudent() {
  console.log("Creating sample student...");
  const studentId = "BA-2025-0001";
  const { hashed, plaintext } = await generateInitialStudentPassword("Okoro", studentId);

  await prisma.student.upsert({
    where: { studentId },
    update: {},
    create: {
      studentId,
      firstName: "John",
      lastName: "Okoro",
      class: "JSS 1",
      password: hashed,
      guardianName: "Mrs. Grace Okoro",
      guardianPhone: "+2348012345678",
    },
  });

  console.log("   John Okoro - JSS 1");
  console.log(`   Card ID: ${studentId}`);
  console.log(`   Initial Password: ${plaintext}\n`);
}

async function main() {
  console.log("🌱 Seeding database...\n");
  await seedAdmin();
  await seedSubjects();
  await seedSession();
  await seedStudent();
  console.log("🎉 Done!\n");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });