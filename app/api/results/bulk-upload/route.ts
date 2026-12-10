// app/api/results/bulk-upload/route.ts
// Bulk Result Upload API — Admin & Teacher
// GET: preloads existing scores for a class + session so edits never wipe prior entries
// POST: validates class/subject scoping per teacher, skips blank rows, recomputes full summaries,
//       persists role-allowed behaviour/attendance/summary fields, and revalidates all portals.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { calculateSubjectResult, calculateResultSummary } from "@/lib/grading";
import { calculateSocialBehaviourScore } from "@/lib/rating";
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
            })
          )
          .min(1, "At least one subject score is required"),
      })
    )
    .min(1, "At least one student result is required"),

  socialBehaviour: z
    .object({
      obedience: RatingEnum.nullable(),
      honesty: RatingEnum.nullable(),
      responsibility: RatingEnum.nullable(),
      selfControl: RatingEnum.nullable(),
      leadership: RatingEnum.nullable(),
      relationshipWithOthers: RatingEnum.nullable(),
      gamesAndSports: RatingEnum.nullable(),
      health: RatingEnum.nullable(),
      neatness: RatingEnum.nullable(),
      manipulativeSkill: RatingEnum.nullable(),
    })
    .optional(),

  attendance: z
    .object({
      schoolOpened: z.number().int().min(0).nullable(),
      schoolPresent: z.number().int().min(0).nullable(),
      sportOpened: z.number().int().min(0).nullable(),
      sportPresent: z.number().int().min(0).nullable(),
      othersOpened: z.number().int().min(0).nullable(),
      othersPresent: z.number().int().min(0).nullable(),
      organizedActivitiesOpened: z.number().int().min(0).nullable(),
      organizedActivitiesPresent: z.number().int().min(0).nullable(),
      remark: z.string().nullable(),
    })
    .optional(),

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
    const preferRole = searchParams.get("portalRole") as
      | "ADMIN"
      | "TEACHER"
      | null;

    const actor = await resolveStaffActor(preferRole || undefined);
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
      return NextResponse.json(
        {
          error:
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

    // Teacher: verify class access against DB
    if (!isAdmin && !teacherCanAccessClass(actor.teacher, className)) {
      return NextResponse.json(
        { error: `Access denied: you are not assigned to ${className}.` },
        { status: 403 }
      );
    }

    // Verify session exists
    const session = await prisma.academicSession.findUnique({
      where: { id: sessionId },
    });
    if (!session) {
      return NextResponse.json(
        { error: "Academic session not found" },
        { status: 404 }
      );
    }

    // Preload all referenced subjects & students in 2 queries (eliminating N+1 lookups)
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

    // Enforce teacher subject authorization before writing anything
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

    const hasBehaviourInput =
      canEditHomeroom &&
      data.socialBehaviour &&
      Object.values(data.socialBehaviour).some((v) => v !== null);
    const behaviourScores = hasBehaviourInput
      ? calculateSocialBehaviourScore(data.socialBehaviour!)
      : null;

    const hasAttendanceInput =
      canEditHomeroom &&
      data.attendance &&
      Object.values(data.attendance).some((v) => v !== null && v !== "");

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

        // Filter out untouched blank scores so we never bloat the DB with null rows
        const nonBlankScores = studentResult.scores.filter(
          (s) =>
            s.firstTest !== null || s.secondTest !== null || s.exam !== null
        );

        if (nonBlankScores.length === 0) {
          skipped++;
          continue;
        }

        // Validate subjects against student's stream/level
        const validScores = nonBlankScores.filter((s) => {
          const subj = subjectMap.get(s.subjectId);
          return (
            subj &&
            isSubjectValidForStudent(subj, student.class, student.studentType)
          );
        });

        if (validScores.length === 0) {
          skipped++;
          continue;
        }

        // Write subject scores in small parallel chunks (safe for PgBouncer)
        const CHUNK_SIZE = 5;
        for (let i = 0; i < validScores.length; i += CHUNK_SIZE) {
          const chunk = validScores.slice(i, i + CHUNK_SIZE);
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
              ...(data.nextTermFees ? { nextTermFees: data.nextTermFees } : {}),
              ...(data.outstandingFees
                ? { outstandingFees: data.outstandingFees }
                : {}),
              ...(data.books ? { books: data.books } : {}),
              ...(data.nextTermBegins
                ? { nextTermBegins: data.nextTermBegins }
                : {}),
              ...(data.headTeacherComment
                ? { headTeacherComment: data.headTeacherComment }
                : {}),
              ...(data.parentName ? { parentName: data.parentName } : {}),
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
            ...homeroomUpdates,
            ...adminUpdates,
          },
          create: {
            studentId: student.id,
            sessionId,
            totalCumulative: summary.totalCumulative,
            totalScore: summary.totalScore,
            percentageAvg: summary.percentageAvg,
            remark: summary.remark,
            uploadedById: actorUserId,
            noInClass: canEditHomeroom ? (data.noInClass ?? null) : null,
            evaluation: canEditHomeroom ? (data.evaluation ?? null) : null,
            classTeacherComment: canEditHomeroom
              ? (data.classTeacherComment || null)
              : null,
            nextTermFees: isAdmin ? (data.nextTermFees || null) : null,
            outstandingFees: isAdmin ? (data.outstandingFees || null) : null,
            books: isAdmin ? (data.books || null) : null,
            nextTermBegins: isAdmin ? (data.nextTermBegins || null) : null,
            headTeacherComment: isAdmin
              ? (data.headTeacherComment || null)
              : null,
            parentName: isAdmin ? (data.parentName || null) : null,
          },
        });

        if (hasBehaviourInput && data.socialBehaviour && behaviourScores) {
          await prisma.socialBehaviour.upsert({
            where: {
              studentId_sessionId: {
                studentId: student.id,
                sessionId,
              },
            },
            update: {
              ...data.socialBehaviour,
              ...behaviourScores,
            },
            create: {
              studentId: student.id,
              sessionId,
              ...data.socialBehaviour,
              ...behaviourScores,
            },
          });
        }

        if (hasAttendanceInput && data.attendance) {
          await prisma.attendance.upsert({
            where: {
              studentId_sessionId: {
                studentId: student.id,
                sessionId,
              },
            },
            update: data.attendance,
            create: {
              studentId: student.id,
              sessionId,
              ...data.attendance,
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
