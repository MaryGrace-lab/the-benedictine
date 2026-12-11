// app/api/results/bulk-upload/route.ts
// Bulk Result Upload API — Admin & Teacher
// GET:  preloads existing scores for a class + session (scoped to teacher's allowed subjects)
// POST: validates class/subject scoping & active session lock for teachers, supports clearing
//       previously saved scores, preserves existing per-student attendance/behaviour fields on
//       partial shared updates, recomputes summaries with class snapshots, and revalidates.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { calculateSubjectResult, calculateResultSummary } from "@/lib/grading";
import { calculateSocialBehaviourScore, BEHAVIOUR_KEYS } from "@/lib/rating";
import {
  resolveStaffActor,
  teacherCanAccessClass,
  teacherCanEditHomeroomFields,
  getTeacherAllowedSubjectIds,
  isSubjectValidForStudent,
} from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";

const RatingEnum = z.enum(["EXCELLENT", "GOOD", "AVERAGE", "POOR", "VERY_POOR"]);
const EvaluationEnum = z.enum([
  "EXCELLENT",
  "GOOD",
  "AVERAGE",
  "BELOW_AVERAGE",
  "POOR",
]);

const PartialAttendanceSchema = z
  .object({
    schoolOpened: z.number().int().min(0).nullable().optional(),
    schoolPresent: z.number().int().min(0).nullable().optional(),
    sportOpened: z.number().int().min(0).nullable().optional(),
    sportPresent: z.number().int().min(0).nullable().optional(),
    othersOpened: z.number().int().min(0).nullable().optional(),
    othersPresent: z.number().int().min(0).nullable().optional(),
    organizedActivitiesOpened: z.number().int().min(0).nullable().optional(),
    organizedActivitiesPresent: z.number().int().min(0).nullable().optional(),
    remark: z.string().nullable().optional(),
  })
  .refine(
    (a) =>
      a.schoolOpened == null ||
      a.schoolPresent == null ||
      a.schoolPresent <= a.schoolOpened,
    { message: "School days present cannot exceed school days opened." }
  )
  .refine(
    (a) =>
      a.sportOpened == null ||
      a.sportPresent == null ||
      a.sportPresent <= a.sportOpened,
    { message: "Sport days present cannot exceed sport days opened." }
  )
  .refine(
    (a) =>
      a.othersOpened == null ||
      a.othersPresent == null ||
      a.othersPresent <= a.othersOpened,
    { message: "Other activities present cannot exceed days opened." }
  )
  .refine(
    (a) =>
      a.organizedActivitiesOpened == null ||
      a.organizedActivitiesPresent == null ||
      a.organizedActivitiesPresent <= a.organizedActivitiesOpened,
    { message: "Organized activities present cannot exceed days opened." }
  );

const BulkUploadSchema = z.object({
  sessionId: z.string().min(1, "Session is required"),
  class: z.string().min(1, "Class is required"),
  portalRole: z.enum(["ADMIN", "TEACHER"]).optional(),
  results: z
    .array(
      z.object({
        studentId: z.string().min(1),
        scores: z
          .array(
            z.object({
              subjectId: z.string().min(1),
              firstTest: z.number().min(0).max(20).nullable(),
              secondTest: z.number().min(0).max(20).nullable(),
              exam: z.number().min(0).max(60).nullable(),
              clear: z.boolean().optional(),
            })
          )
          .min(1, "At least one subject score is required"),
      })
    )
    .min(1, "At least one student result is required"),

  socialBehaviour: z
    .object({
      obedience: RatingEnum.nullable().optional(),
      honesty: RatingEnum.nullable().optional(),
      responsibility: RatingEnum.nullable().optional(),
      selfControl: RatingEnum.nullable().optional(),
      leadership: RatingEnum.nullable().optional(),
      relationshipWithOthers: RatingEnum.nullable().optional(),
      gamesAndSports: RatingEnum.nullable().optional(),
      health: RatingEnum.nullable().optional(),
      neatness: RatingEnum.nullable().optional(),
      manipulativeSkill: RatingEnum.nullable().optional(),
    })
    .optional(),

  attendance: PartialAttendanceSchema.optional(),

  noInClass: z.number().int().min(0).nullable().optional(),
  evaluation: EvaluationEnum.nullable().optional(),
  classTeacherComment: z.string().nullable().optional(),
  nextTermFees: z.string().nullable().optional(),
  outstandingFees: z.string().nullable().optional(),
  books: z.string().nullable().optional(),
  nextTermBegins: z.string().nullable().optional(),
  headTeacherComment: z.string().nullable().optional(),
  parentName: z.string().nullable().optional(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const className = searchParams.get("class");
    const sessionId = searchParams.get("sessionId");
    const rawPortalRole = searchParams.get("portalRole");
    const preferRole =
      rawPortalRole === "ADMIN" || rawPortalRole === "TEACHER"
        ? rawPortalRole
        : undefined;

    const actor = await resolveStaffActor(preferRole);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!className || !sessionId) {
      return NextResponse.json(
        { error: "Missing class or sessionId" },
        { status: 400 }
      );
    }

    const isAdmin = actor.kind === "ADMIN";
    if (!isAdmin && !teacherCanAccessClass(actor.teacher, className)) {
      return NextResponse.json(
        { error: `Access denied for ${className}` },
        { status: 403 }
      );
    }

    const allowedSubjectIds = isAdmin
      ? null
      : getTeacherAllowedSubjectIds(actor.teacher, className);

    // Scoped teacher with zero subjects in this class gets an empty score map
    if (allowedSubjectIds !== null && allowedSubjectIds.size === 0) {
      return NextResponse.json(
        { scoresByStudent: {} },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const students = await prisma.student.findMany({
      where: { class: className },
      select: { id: true, studentId: true },
    });
    const studentDbIds = students.map((s) => s.id);
    const dbIdToCardId = new Map(students.map((s) => [s.id, s.studentId]));

    const existingResults =
      studentDbIds.length > 0
        ? await prisma.result.findMany({
            where: {
              studentId: { in: studentDbIds },
              sessionId,
              ...(allowedSubjectIds !== null
                ? { subjectId: { in: Array.from(allowedSubjectIds) } }
                : {}),
            },
            select: {
              studentId: true,
              subjectId: true,
              firstTest: true,
              secondTest: true,
              exam: true,
            },
          })
        : [];

    const scoresByStudent: Record<
      string,
      Record<
        string,
        {
          firstTest: number | null;
          secondTest: number | null;
          exam: number | null;
        }
      >
    > = {};

    for (const r of existingResults) {
      const cardId = dbIdToCardId.get(r.studentId);
      if (!cardId) continue;
      if (!scoresByStudent[cardId]) scoresByStudent[cardId] = {};
      scoresByStudent[cardId][r.subjectId] = {
        firstTest: r.firstTest,
        secondTest: r.secondTest,
        exam: r.exam,
      };
    }

    return NextResponse.json(
      { scoresByStudent },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Bulk preload error:", error);
    return NextResponse.json(
      { error: "Failed to load existing class scores" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validation = BulkUploadSchema.safeParse(body);

    if (!validation.success) {
      const firstIssue = validation.error.issues[0]?.message;
      return NextResponse.json(
        {
          error:
            firstIssue ||
            "Validation failed. Ensure all scores are within range (Tests 0–20, Exam 0–60).",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = validation.data;
    const actor = await resolveStaffActor(data.portalRole);

    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { sessionId, class: className, results } = data;
    const isAdmin = actor.kind === "ADMIN";
    const actorUserId = isAdmin ? actor.userId : actor.teacher.userId;

    const session = await prisma.academicSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) {
      return NextResponse.json(
        { error: "Academic session not found" },
        { status: 404 }
      );
    }

    if (!isAdmin) {
      if (!session.isActive) {
        return NextResponse.json(
          {
            error:
              "This academic session is closed. Only an Administrator can bulk upload into past sessions.",
          },
          { status: 403 }
        );
      }
      if (!teacherCanAccessClass(actor.teacher, className)) {
        return NextResponse.json(
          { error: `Access denied: you are not assigned to ${className}.` },
          { status: 403 }
        );
      }
    }

    const allSubjectIds = Array.from(
      new Set(results.flatMap((r) => r.scores.map((s) => s.subjectId)))
    );
    const allCardIds = Array.from(new Set(results.map((r) => r.studentId)));

    const [subjects, students] = await Promise.all([
      prisma.subject.findMany({ where: { id: { in: allSubjectIds } } }),
      prisma.student.findMany({
        where: { studentId: { in: allCardIds } },
        select: {
          id: true,
          studentId: true,
          firstName: true,
          lastName: true,
          class: true,
          studentType: true,
        },
      }),
    ]);

    const subjectMap = new Map(subjects.map((s) => [s.id, s]));
    const studentMap = new Map(students.map((s) => [s.studentId, s]));

    const allowedSubjectIds = isAdmin
      ? null
      : getTeacherAllowedSubjectIds(actor.teacher, className);

    if (allowedSubjectIds !== null) {
      for (const subjectId of allSubjectIds) {
        if (!allowedSubjectIds.has(subjectId)) {
          const subjectName = subjectMap.get(subjectId)?.name ?? subjectId;
          return NextResponse.json(
            {
              error: `Access denied: you are not assigned to teach "${subjectName}" for ${className}.`,
            },
            { status: 403 }
          );
        }
      }
    }

    const canEditHomeroom =
      isAdmin || teacherCanEditHomeroomFields(actor.teacher, className);

    // Extract ONLY defined non-null attendance fields so shared updates NEVER wipe per-student attendance
    const partialAttendanceUpdate: Record<string, number | string> = {};
    if (canEditHomeroom && data.attendance) {
      for (const [key, value] of Object.entries(data.attendance)) {
        if (value !== undefined && value !== null && value !== "") {
          partialAttendanceUpdate[key] = value;
        }
      }
    }
    const hasAttendanceUpdate = Object.keys(partialAttendanceUpdate).length > 0;

    // Extract ONLY defined non-null socialBehaviour traits to merge safely with existing traits
    const partialBehaviourTraits: Record<string, string> = {};
    if (canEditHomeroom && data.socialBehaviour) {
      for (const key of BEHAVIOUR_KEYS) {
        const val = data.socialBehaviour[key];
        if (val !== undefined && val !== null) {
          partialBehaviourTraits[key] = val;
        }
      }
    }
    const hasBehaviourUpdate = Object.keys(partialBehaviourTraits).length > 0;

    const trimmedAdmin = {
      nextTermFees: data.nextTermFees?.trim() || "",
      outstandingFees: data.outstandingFees?.trim() || "",
      books: data.books?.trim() || "",
      nextTermBegins: data.nextTermBegins?.trim() || "",
      headTeacherComment: data.headTeacherComment?.trim() || "",
      parentName: data.parentName?.trim() || "",
    };

    let processed = 0;
    let skipped = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const studentResult of results) {
      try {
        const student = studentMap.get(studentResult.studentId);

        if (!student || student.class !== className) {
          failed++;
          errors.push(
            `${studentResult.studentId}: Student not found or not enrolled in ${className}`
          );
          continue;
        }

        const scoresToUpsert: typeof studentResult.scores = [];
        const subjectIdsToDelete: string[] = [];
        let invalidForStudent = 0;

        for (const s of studentResult.scores) {
          const isBlank =
            s.firstTest === null && s.secondTest === null && s.exam === null;

          if (isBlank) {
            if (s.clear) {
              subjectIdsToDelete.push(s.subjectId);
            }
            continue;
          }

          const subj = subjectMap.get(s.subjectId);
          if (
            !subj ||
            !subj.isActive ||
            !isSubjectValidForStudent(subj, student.class, student.studentType)
          ) {
            invalidForStudent++;
            errors.push(
              `${studentResult.studentId}: Subject "${subj?.name ?? s.subjectId}" is not valid for ${student.class}${student.studentType ? ` (${student.studentType})` : ""}`
            );
            continue;
          }

          scoresToUpsert.push(s);
        }

        if (scoresToUpsert.length === 0 && subjectIdsToDelete.length === 0) {
          if (invalidForStudent > 0) {
            failed++;
          } else {
            skipped++;
          }
          continue;
        }

        // Delete explicitly cleared scores
        if (subjectIdsToDelete.length > 0) {
          await prisma.result.deleteMany({
            where: {
              studentId: student.id,
              sessionId,
              subjectId: { in: subjectIdsToDelete },
            },
          });
        }

        // Write non-blank subject scores in small parallel chunks (safe for PgBouncer)
        const CHUNK_SIZE = 5;
        for (let i = 0; i < scoresToUpsert.length; i += CHUNK_SIZE) {
          const chunk = scoresToUpsert.slice(i, i + CHUNK_SIZE);
          await Promise.all(
            chunk.map((score) => {
              const calculation = calculateSubjectResult(
                score.firstTest,
                score.secondTest,
                score.exam
              );
              return prisma.result.upsert({
                where: {
                  studentId_subjectId_sessionId: {
                    studentId: student.id,
                    subjectId: score.subjectId,
                    sessionId,
                  },
                },
                update: {
                  firstTest: score.firstTest,
                  secondTest: score.secondTest,
                  exam: score.exam,
                  total: calculation.total,
                  grade: calculation.grade,
                  uploadedById: actorUserId,
                },
                create: {
                  studentId: student.id,
                  subjectId: score.subjectId,
                  sessionId,
                  firstTest: score.firstTest,
                  secondTest: score.secondTest,
                  exam: score.exam,
                  total: calculation.total,
                  grade: calculation.grade,
                  uploadedById: actorUserId,
                },
              });
            })
          );
        }

        // Recompute ResultSummary across ALL saved subjects for this student/term
        const allStudentResults = await prisma.result.findMany({
          where: { studentId: student.id, sessionId },
          select: { total: true },
        });
        const summary = calculateResultSummary(
          allStudentResults.map((r) => r.total)
        );

        const homeroomUpdates = canEditHomeroom
          ? {
              ...(data.noInClass !== undefined && data.noInClass !== null
                ? { noInClass: data.noInClass }
                : {}),
              ...(data.evaluation !== undefined && data.evaluation !== null
                ? { evaluation: data.evaluation }
                : {}),
              ...(data.classTeacherComment !== undefined &&
              data.classTeacherComment !== null &&
              data.classTeacherComment.trim() !== ""
                ? { classTeacherComment: data.classTeacherComment.trim() }
                : {}),
            }
          : {};

        const adminUpdates = isAdmin
          ? {
              ...(trimmedAdmin.nextTermFees
                ? { nextTermFees: trimmedAdmin.nextTermFees }
                : {}),
              ...(trimmedAdmin.outstandingFees
                ? { outstandingFees: trimmedAdmin.outstandingFees }
                : {}),
              ...(trimmedAdmin.books ? { books: trimmedAdmin.books } : {}),
              ...(trimmedAdmin.nextTermBegins
                ? { nextTermBegins: trimmedAdmin.nextTermBegins }
                : {}),
              ...(trimmedAdmin.headTeacherComment
                ? { headTeacherComment: trimmedAdmin.headTeacherComment }
                : {}),
              ...(trimmedAdmin.parentName
                ? { parentName: trimmedAdmin.parentName }
                : {}),
            }
          : {};

        await prisma.resultSummary.upsert({
          where: {
            studentId_sessionId: {
              studentId: student.id,
              sessionId,
            },
          },
          update: {
            totalCumulative: summary.totalCumulative,
            totalScore: summary.totalScore,
            percentageAvg: summary.percentageAvg,
            remark: summary.remark,
            uploadedById: actorUserId,
            ...(session.isActive
              ? { studentClass: student.class, studentType: student.studentType }
              : {}),
            ...homeroomUpdates,
            ...adminUpdates,
          },
          create: {
            studentId: student.id,
            sessionId,
            studentClass: student.class,
            studentType: student.studentType,
            totalCumulative: summary.totalCumulative,
            totalScore: summary.totalScore,
            percentageAvg: summary.percentageAvg,
            remark: summary.remark,
            uploadedById: actorUserId,
            noInClass: canEditHomeroom ? (data.noInClass ?? null) : null,
            evaluation: canEditHomeroom ? (data.evaluation ?? null) : null,
            classTeacherComment: canEditHomeroom
              ? (data.classTeacherComment?.trim() || null)
              : null,
            nextTermFees: isAdmin ? (trimmedAdmin.nextTermFees || null) : null,
            outstandingFees: isAdmin
              ? (trimmedAdmin.outstandingFees || null)
              : null,
            books: isAdmin ? (trimmedAdmin.books || null) : null,
            nextTermBegins: isAdmin ? (trimmedAdmin.nextTermBegins || null) : null,
            headTeacherComment: isAdmin
              ? (trimmedAdmin.headTeacherComment || null)
              : null,
            parentName: isAdmin ? (trimmedAdmin.parentName || null) : null,
          },
        });

        if (hasBehaviourUpdate) {
          const existingBehaviour = await prisma.socialBehaviour.findUnique({
            where: {
              studentId_sessionId: { studentId: student.id, sessionId },
            },
          });
          const mergedTraits: Record<string, unknown> = {};
          for (const key of BEHAVIOUR_KEYS) {
            mergedTraits[key] =
              partialBehaviourTraits[key] ??
              (existingBehaviour ? existingBehaviour[key] : null);
          }
          const mergedScores = calculateSocialBehaviourScore(mergedTraits);

          await prisma.socialBehaviour.upsert({
            where: {
              studentId_sessionId: { studentId: student.id, sessionId },
            },
            update: {
              ...partialBehaviourTraits,
              ...mergedScores,
            },
            create: {
              studentId: student.id,
              sessionId,
              ...partialBehaviourTraits,
              ...mergedScores,
            },
          });
        }

        if (hasAttendanceUpdate) {
          await prisma.attendance.upsert({
            where: {
              studentId_sessionId: { studentId: student.id, sessionId },
            },
            update: partialAttendanceUpdate,
            create: {
              studentId: student.id,
              sessionId,
              ...partialAttendanceUpdate,
            },
          });
        }

        processed++;
      } catch (err) {
        failed++;
        errors.push(`${studentResult.studentId}: Failed to save record`);
        console.error(`Bulk upload error for ${studentResult.studentId}:`, err);
      }
    }

    revalidateAllPortals();

    return NextResponse.json({
      success: true,
      processed,
      skipped,
      failed,
      errors: errors.length > 0 ? errors.slice(0, 20) : undefined,
      message: `Saved ${processed} student${processed === 1 ? "" : "s"}${skipped > 0 ? `, ${skipped} unchanged` : ""}${failed > 0 ? `, ${failed} failed` : ""}.`,
    });
  } catch (error) {
    console.error("Bulk upload error:", error);
    return NextResponse.json(
      { error: "Failed to process bulk upload" },
      { status: 500 }
    );
  }
}
