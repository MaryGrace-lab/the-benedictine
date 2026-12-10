// prisma/sync-subjects.ts
// ──────────────────────────────────────────────
// Idempotently adds the corrected subject catalogue (lib/subjects.ts) to the
// database. It never deletes or renames existing subjects, so historical
// results and report cards keep resolving. Legacy subjects simply stop being
// offered for new uploads once the catalogue rows exist.
//
//   npm run db:sync-subjects            → apply
//   npm run db:sync-subjects -- --dry   → report only, no writes
// ──────────────────────────────────────────────
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { SUBJECT_CATALOGUE, isCatalogueSubject } from "../lib/subjects";

async function main() {
  const dryRun = process.argv.includes("--dry");
  const existing = await prisma.subject.findMany({
    select: { id: true, name: true, level: true, stream: true },
  });

  const missing = SUBJECT_CATALOGUE.filter(
    (c) =>
      !existing.some(
        (e) =>
          e.level === c.level &&
          (e.stream ?? null) === c.stream &&
          e.name.trim().toLowerCase() === c.name.toLowerCase()
      )
  );
  const legacy = existing.filter((e) => !isCatalogueSubject(e));

  console.log(`Catalogue subjects: ${SUBJECT_CATALOGUE.length}`);
  console.log(`Already present:    ${SUBJECT_CATALOGUE.length - missing.length}`);
  console.log(`To create:          ${missing.length}`);
  for (const m of missing) console.log(`  + ${m.level} ${m.stream ?? "-"}  ${m.name}`);
  console.log(`Legacy (kept, hidden from new uploads): ${legacy.length}`);
  for (const l of legacy) console.log(`  · ${l.level} ${l.stream ?? "-"}  ${l.name}`);

  if (dryRun) {
    console.log("\nDry run — no changes written.");
    return;
  }

  // Small, bounded writes (PgBouncer-friendly): one create per missing subject.
  for (const m of missing) {
    await prisma.subject.create({ data: { name: m.name, level: m.level, stream: m.stream } });
  }
  console.log(`\nCreated ${missing.length} subject(s).`);
  console.log(
    "Next: re-assign teachers to the new subjects in Admin → Teachers (assignments point at subject ids)."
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
