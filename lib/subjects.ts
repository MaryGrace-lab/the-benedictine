// lib/subjects.ts
// ──────────────────────────────────────────────
// Single source of truth for the school's subject catalogue.
// Used by prisma/seed.ts, prisma/sync-subjects.ts, the subjects API and
// result validation. Subject rows themselves live in the database.
//
//   JSS 1 – JSS 3   → level "JSS",  stream null
//   SSS 1           → level "SSS",  stream "SSS1"   (no stream split yet)
//   SSS 2 – SSS 3   → level "SSS",  stream "ALL" (shared by Art & Science),
//                                   "ART" or "SCIENCE"
//
// Subjects that are no longer in the catalogue are kept in the database so
// historical results and report cards still resolve, but they are not offered
// for new uploads once the catalogue has been synced.
// ──────────────────────────────────────────────

export const SSS1_STREAM = "SSS1";

export interface CatalogueSubject {
  name: string;
  level: "JSS" | "SSS";
  stream: string | null;
}

export const JSS_SUBJECTS = [
  "English Studies",
  "Mathematics",
  "Christian Religious Studies",
  "Social and Citizenship Studies",
  "Cultural and Creative Arts (CCA)",
  "Intermediate Science",
  "Digital Technologies",
  "Business Studies",
  "Nigerian History",
] as const;

export const SSS1_SUBJECTS = [
  "English Language",
  "General Mathematics",
  "Citizenship and Heritage Studies",
  "Digital Technologies",
  "Biology",
  "Chemistry",
  "Physics",
  "Agriculture",
  "Geography",
  "Government",
  "Christian Religious Studies",
  "Literature in English",
  "Marketing",
  "Economics",
] as const;

/** SSS 2 – SSS 3 subjects taken by both the Art and Science streams. */
export const SSS_SHARED_SUBJECTS = [
  "English Studies",
  "General Mathematics",
  "Economics",
  "Marketing",
  "Citizenship and Heritage Studies",
  "Biology",
] as const;

export const SSS_ART_SUBJECTS = [
  "Christian Religious Studies",
  "Literature in English",
  "Government",
] as const;

export const SSS_SCIENCE_SUBJECTS = [
  "Physics",
  "Chemistry",
  "Geography",
  "Agricultural Science",
] as const;

export const SUBJECT_CATALOGUE: CatalogueSubject[] = [
  ...JSS_SUBJECTS.map((name) => ({ name, level: "JSS" as const, stream: null })),
  ...SSS1_SUBJECTS.map((name) => ({ name, level: "SSS" as const, stream: SSS1_STREAM })),
  ...SSS_SHARED_SUBJECTS.map((name) => ({ name, level: "SSS" as const, stream: "ALL" })),
  ...SSS_ART_SUBJECTS.map((name) => ({ name, level: "SSS" as const, stream: "ART" })),
  ...SSS_SCIENCE_SUBJECTS.map((name) => ({ name, level: "SSS" as const, stream: "SCIENCE" })),
];

const catalogueKey = (s: { name: string; level: string; stream: string | null }) =>
  `${s.level}|${s.stream ?? ""}|${s.name.trim().toLowerCase()}`;

const CATALOGUE_KEYS = new Set(SUBJECT_CATALOGUE.map(catalogueKey));

export function isCatalogueSubject(subject: {
  name: string;
  level: string;
  stream: string | null;
}): boolean {
  return CATALOGUE_KEYS.has(catalogueKey(subject));
}

/** True for "SSS 1", "SSS1", "SS 1", "SS1" (case-insensitive). */
export function isSss1Class(className: string | null | undefined): boolean {
  if (!className) return false;
  return /^S{2,3}\s*1$/i.test(className.trim());
}

/**
 * Filters a subject list to active subjects (`isActive !== false`).
 * Admin-managed subjects live in the database; this helper no longer rejects
 * custom subjects added through the Admin Portal.
 */
export function preferCatalogueSubjects<
  T extends { name: string; level: string; stream: string | null; isActive?: boolean },
>(subjects: T[]): T[] {
  return subjects.filter((s) => s.isActive !== false);
}

/**
 * Prisma `where` for the active subjects a student in `className` (with optional
 * SSS 2/3 `stream`) may take. Pair with {@link selectSubjectsForClass}.
 */
export function subjectWhereForClass(
  className: string,
  stream?: string | null,
  options?: { includeInactive?: boolean }
): Record<string, unknown> {
  const activeFilter = options?.includeInactive ? {} : { isActive: true };
  const isSSS = className.trim().toUpperCase().startsWith("SS");
  if (!isSSS) return { level: "JSS", ...activeFilter };
  if (isSss1Class(className)) return { level: "SSS", ...activeFilter };
  if (stream) {
    return {
      level: "SSS",
      ...activeFilter,
      OR: [{ stream }, { stream: "ALL" }],
    };
  }
  return {
    level: "SSS",
    ...activeFilter,
    NOT: { stream: SSS1_STREAM },
  };
}

/**
 * Post-filters subjects fetched with {@link subjectWhereForClass}:
 * - Excludes archived subjects (`isActive === false`)
 * - SSS 1 gets only `stream === "SSS1"` subjects (falling back if unseeded)
 * - Every other class excludes `SSS1` subjects and returns all active DB subjects
 */
export function selectSubjectsForClass<
  T extends { name: string; level: string; stream: string | null; isActive?: boolean },
>(subjects: T[], className: string | null | undefined): T[] {
  const active = subjects.filter((s) => s.isActive !== false);
  if (isSss1Class(className)) {
    const sss1 = active.filter((s) => s.stream === SSS1_STREAM);
    return sss1.length > 0 ? sss1 : active;
  }
  return active.filter((s) => s.stream !== SSS1_STREAM);
}

/** Human-readable group badge for a subject's (level, stream) pair */
export function formatSubjectScope(level: string, stream: string | null): string {
  if (level === "JSS") return "JSS 1–3";
  if (stream === SSS1_STREAM) return "SSS 1";
  if (stream === "ALL") return "SSS 2–3 · Shared";
  if (stream === "SCIENCE") return "SSS 2–3 · Science";
  if (stream === "ART") return "SSS 2–3 · Art";
  if (stream === "COMMERCIAL") return "SSS 2–3 · Commercial";
  return `${level}${stream ? ` · ${stream}` : ""}`;
}
