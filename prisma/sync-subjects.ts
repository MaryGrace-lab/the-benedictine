// prisma/sync-subjects.ts
// ──────────────────────────────────────────────
// Replaces the database's Subject table with the exact catalogue in
// lib/subjects.ts:
//   1. Creates any missing catalogue subjects.
//   2. Remaps known legacy subject equivalents on TeacherAssignment & Result
//      (skipping collisions cleanly).
//   3. Removes TeacherAssignment rows pointing to retired subjects.
//   4. Deletes all legacy Subject rows that have no remaining Result rows
//      (pass --prune-legacy-results to also remove retired unmapped results
//      and recompute affected ResultSummary records).
//
//   npm run db:sync-subjects -- --dry                   → preview only
//   npm run db:sync-subjects                            → sync & remove unused legacy subjects
//   npm run db:sync-subjects -- --prune-legacy-results  → full replacement
// ──────────────────────────────────────────────
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { SUBJECT_CATALOGUE, isCatalogueSubject } from "../lib/subjects";
import { calculateResultSummary } from "../lib/grading";

const LEGACY_REMAP: Array<{
  from: { level: string; stream: string | null; name: string };
  to: { level: string; stream: string | null; name: string };
}> = [
  {
    from: { level: "JSS", stream: null, name: "Christian Religions Studies" },
    to: { level: "JSS", stream: null, name: "Christian Religious Studies" },
  },
  {
    from: { level: "JSS", stream: null, name: "English Language" },
    to: { level: "JSS", stream: null, name: "English Studies" },
  },
  {
    from: { level: "JSS", stream: null, name: "Social Studies" },
    to: { level: "JSS", stream: null, name: "Social and Citizenship Studies" },
  },
  {
    from: { level: "JSS", stream: null, name: "Creative/ Fine Art" },
    to: { level: "JSS", stream: null, name: "Cultural and Creative Arts (CCA)" },
  },
  {
    from: { level: "JSS", stream: null, name: "Basic Science" },
    to: { level: "JSS", stream: null, name: "Intermediate Science" },
  },
  {
    from: { level: "JSS", stream: null, name: "Computer" },
    to: { level: "JSS", stream: null, name: "Digital Technologies" },
  },
  {
    from: { level: "SSS", stream: "SCIENCE", name: "Biology" },
    to: { level: "SSS", stream: "ALL", name: "Biology" },
  },
  {
    from: { level: "SSS", stream: "ALL", name: "English Language" },
    to: { level: "SSS", stream: "ALL", name: "English Studies" },
  },
  {
    from: { level: "SSS", stream: "ALL", name: "Mathematics" },
    to: { level: "SSS", stream: "ALL", name: "General Mathematics" },
  },
  {
    from: { level: "SSS", stream: "ALL", name: "Civic Education" },
    to: { level: "SSS", stream: "ALL", name: "Citizenship and Heritage Studies" },
  },
];

const keyOf = (s: { level: string; stream: string | null; name: string }) =>
  `${s.level}|${s.stream ?? ""}|${s.name.trim().toLowerCase()}`;

async function main() {
  const dryRun = process.argv.includes("--dry");
  const pruneLegacyResults = process.argv.includes("--prune-legacy-results");

  let existing = await prisma.subject.findMany({
    select: {
      id: true,
      name: true,
      level: true,
      stream: true,
      _count: { select: { results: true, teacherAssignments: true } },
    },
  });

  const existingByKey = new Map(existing.map((e) => [keyOf(e), e]));

  const missing = SUBJECT_CATALOGUE.filter((c) => !existingByKey.has(keyOf(c)));
  const legacy = existing.filter((e) => !isCatalogueSubject(e));

  console.log(`Catalogue subjects: ${SUBJECT_CATALOGUE.length}`);
  console.log(`Already present:    ${SUBJECT_CATALOGUE.length - missing.length}`);
  console.log(`To create:          ${missing.length}`);
  for (const m of missing) console.log(`  + ${m.level} ${m.stream ?? "-"}  ${m.name}`);
  console.log(`Legacy subjects to replace/remove: ${legacy.length}`);
  for (const l of legacy) {
    console.log(
      `  - ${l.level} ${l.stream ?? "-"}  ${l.name} (results=${l._count.results}, teachers=${l._count.teacherAssignments})`
    );
  }

  if (dryRun) {
    console.log("\nDry run — no changes written.");
    return;
  }

  // 1. Create missing catalogue subjects
  for (const m of missing) {
    await prisma.subject.create({
      data: { name: m.name, level: m.level, stream: m.stream },
    });
  }

  // Refresh map after creates
  existing = await prisma.subject.findMany({
    select: {
      id: true,
      name: true,
      level: true,
      stream: true,
      _count: { select: { results: true, teacherAssignments: true } },
    },
  });
  const byKey = new Map(existing.map((e) => [keyOf(e), e]));

  // 2. Remap known legacy equivalents on TeacherAssignment & Result
  for (const rule of LEGACY_REMAP) {
    const fromSubj = byKey.get(keyOf(rule.from));
    const toSubj = byKey.get(keyOf(rule.to));
    if (!fromSubj || !toSubj || fromSubj.id === toSubj.id) continue;

    // Remap teacher assignments
    const tAssigns = await prisma.teacherAssignment.findMany({
      where: { subjectId: fromSubj.id },
    });
    for (const ta of tAssigns) {
      const collision = await prisma.teacherAssignment.findUnique({
        where: {
          teacherId_className_subjectId: {
            teacherId: ta.teacherId,
            className: ta.className,
            subjectId: toSubj.id,
          },
        },
      });
      if (collision) {
        await prisma.teacherAssignment.delete({ where: { id: ta.id } });
      } else {
        await prisma.teacherAssignment.update({
          where: { id: ta.id },
          data: { subjectId: toSubj.id },
        });
      }
    }

    // Remap results
    const resRows = await prisma.result.findMany({
      where: { subjectId: fromSubj.id },
    });
    for (const r of resRows) {
      const collision = await prisma.result.findUnique({
        where: {
          studentId_subjectId_sessionId: {
            studentId: r.studentId,
            subjectId: toSubj.id,
            sessionId: r.sessionId,
          },
        },
      });
      if (collision) {
        await prisma.result.delete({ where: { id: r.id } });
      } else {
        await prisma.result.update({
          where: { id: r.id },
          data: { subjectId: toSubj.id },
        });
      }
    }
  }

  // 3. Remove remaining teacher assignments pointing to legacy subjects
  const legacyIds = existing
    .filter((e) => !isCatalogueSubject(e))
    .map((e) => e.id);

  if (legacyIds.length > 0) {
    const removedAssigns = await prisma.teacherAssignment.deleteMany({
      where: { subjectId: { in: legacyIds } },
    });
    if (removedAssigns.count > 0) {
      console.log(`Removed ${removedAssigns.count} retired teacher assignment(s).`);
    }
  }

  // 4. Optionally prune unmapped legacy results and recompute affected ResultSummary rows
  const affectedPairs = new Map<string, { studentId: string; sessionId: string }>();
  if (pruneLegacyResults && legacyIds.length > 0) {
    const legacyResults = await prisma.result.findMany({
      where: { subjectId: { in: legacyIds } },
      select: { id: true, studentId: true, sessionId: true },
    });
    for (const r of legacyResults) {
      affectedPairs.set(`${r.studentId}::${r.sessionId}`, {
        studentId: r.studentId,
        sessionId: r.sessionId,
      });
    }
    if (legacyResults.length > 0) {
      const deleted = await prisma.result.deleteMany({
        where: { subjectId: { in: legacyIds } },
      });
      console.log(`Removed ${deleted.count} retired legacy result row(s).`);
    }
  }

  // 5. Delete every legacy subject with 0 remaining results
  const remainingLegacy = await prisma.subject.findMany({
    where: { id: { in: legacyIds } },
    select: {
      id: true,
      name: true,
      level: true,
      stream: true,
      _count: { select: { results: true } },
    },
  });

  let deletedSubjects = 0;
  let keptSubjects = 0;
  for (const l of remainingLegacy) {
    if (l._count.results === 0) {
      await prisma.subject.delete({ where: { id: l.id } });
      deletedSubjects++;
    } else {
      await prisma.subject.update({
        where: { id: l.id },
        data: { isActive: false },
      });
      keptSubjects++;
      console.log(
        `  ! Archived legacy subject with ${l._count.results} result(s): ${l.level} ${l.stream ?? "-"} ${l.name}`
      );
    }
  }

  // 6. Recompute affected ResultSummary records
  for (const { studentId, sessionId } of affectedPairs.values()) {
    const studentResults = await prisma.result.findMany({
      where: { studentId, sessionId },
      select: { total: true },
    });
    const summary = calculateResultSummary(studentResults.map((r) => r.total));
    await prisma.resultSummary.updateMany({
      where: { studentId, sessionId },
      data: {
        totalCumulative: summary.totalCumulative,
        totalScore: summary.totalScore,
        percentageAvg: summary.percentageAvg,
        remark: summary.remark,
      },
    });
  }

  const finalCount = await prisma.subject.count();
  console.log(
    `\nSync complete: created ${missing.length}, deleted ${deletedSubjects} legacy subject(s), kept ${keptSubjects}. Total subjects in DB: ${finalCount}.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
