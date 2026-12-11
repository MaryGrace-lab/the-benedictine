// app/api/results/upload/route.ts
// Result Upload & Edit API — Admin & Teacher
// Enforces DB-verified class & subject scoping, active-session lock for Teachers,
// role-based report card field restrictions, attendance bounds, clean deletion of cleared
// scores/behaviour/attendance, class snapshots on ResultSummary, and immediate revalidation.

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

const AttendanceSchema = z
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
  .refine(
    (a) =>
      a.schoolOpened === null ||
      a.schoolPresent === null ||
      a.schoolPresent <= a.schoolOpened,
    { message: "School days present cannot exceed school days opened." }
  )
  .refine(
    (a) =>
      a.sportOpened === null ||
      a.sportPresent === null ||
      a.sportPresent <= a.sportOpened,
    { message: "Sport days present cannot exceed sport days opened." }
  )
  .refine(
    (a) =>
      a.othersOpened === null ||
      a.othersPresent === null ||
      a.othersPresent <= a.othersOpened,
    { message: "Other activities present cannot exceed days opened." }
  )
  .refine(
    (a) =>
      a.organizedActivitiesOpened === null ||
      a.organizedActivitiesPresent === null ||
      a.organizedActivitiesPresent <= a.organizedActivitiesOpened,
    { message: "Organized activities present cannot exceed days opened." }
  );

const ResultUploadSchema = z.object({
  studentId: z.string().min(1, "Student is required"),
  sessionId: z.string().min(1, "Session is required"),
  portalRole: z.enum(["ADMIN", "TEACHER"]).optional(),
  results: z
    .array(
      z.object({
        subjectId: z.string().min(1),
        firstTest: z.number().min(0).max(20).nullable(),
        secondTest: z.number().min(0).max(20).nullable(),
        exam: z.number().min(0).max(60).nullable(),
      })
    )
    .default([]),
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
  attendance: AttendanceSchema.optional(),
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

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validation = ResultUploadSchema.safeParse(body);

    if (!validation.success) {
      const firstIssue = validation.error.issues[0]?.message;
      return NextResponse.json(
        {
          error:
            firstIssue ||
            "Validation failed. Please check score ranges (Tests 0–20, Exam 0–60) and attendance values.",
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

    const [student, session] = await Promise.all([
      prisma.student.findUnique({
        where: { studentId: data.studentId },
        select: {
          id: true,
          studentId: true,
          firstName: true,
          lastName: true,
          class: true,
          studentType: true,
        },
      }),
      prisma.academicSession.findUnique({
        where: { id: data.sessionId },
      }),
    ]);

    if (!student) {
      return NextResponse.json(
        { error: "Student profile not found" },
        { status: 404 }
      );
    }

    if (!session) {
      return NextResponse.json(
        { error: "Academic session not found" },
        { status: 404 }
      );
    }

    const isAdmin = actor.kind === "ADMIN";
    const actorUserId = isAdmin ? actor.userId : actor.teacher.userId;

    // ── Teacher active-session & class authorization (verified against live DB) ──
    if (!isAdmin) {
      if (!session.isActive) {
        return NextResponse.json(
          {
            error:
              "This academic session is closed. Only an Administrator can edit past session results.",
          },
          { status: 403 }
        );
      }
      if (!teacherCanAccessClass(actor.teacher, student.class)) {
        return NextResponse.json(
          {
            error: `Access denied: you are not assigned to ${student.class}.`,
          },
          { status: 403 }
        );
      }
    }

    // Load existing recorded subjects for (student, session) so historical/archived/pre-promotion
    // subjects remain editable & clearable on past terms
    const existingResultRows = await prisma.result.findMany({
      where: { studentId: student.id, sessionId: data.sessionId },
      select: { subjectId: true },
    });
    const existingSubjectIdSet = new Set(existingResultRows.map((r) => r.subjectId));

    // ── Validate submitted subjects against DB & teacher's subject assignments ──
    const submittedSubjectIds = Array.from(
      new Set(data.results.map((r) => r.subjectId))
    );

    const allowedSubjectIds = isAdmin
      ? null
      : getTeacherAllowedSubjectIds(actor.teacher, student.class);

    if (submittedSubjectIds.length > 0) {
      const subjects = await prisma.subject.findMany({
        where: { id: { in: submittedSubjectIds } },
      });
      const subjectMap = new Map(subjects.map((s) => [s.id, s]));

      for (const subjectId of submittedSubjectIds) {
        const subject = subjectMap.get(subjectId);
        if (!subject) {
          return NextResponse.json(
            { error: "One or more selected subjects do not exist." },
            { status: 400 }
          );
        }

        const isHistoricalExisting = existingSubjectIdSet.has(subjectId);
        if (
          !isHistoricalExisting &&
          (!subject.isActive ||
            !isSubjectValidForStudent(subject, student.class, student.studentType))
        ) {
          return NextResponse.json(
            {
              error: `Subject "${subject.name}" is not valid for ${student.class}${student.studentType ? ` (${student.studentType})` : ""}.`,
            },
            { status: 400 }
          );
        }

        if (allowedSubjectIds !== null && !allowedSubjectIds.has(subjectId)) {
          return NextResponse.json(
            {
              error: `Access denied: you are not assigned to teach "${subject.name}" for ${student.class}.`,
            },
            { status: 403 }
          );
        }
      }
    }

    // ── Save non-empty subject results & delete cleared ones (no blank ghost rows) ──
    let savedCount = 0;
    let deletedCount = 0;

    for (const subjectResult of data.results) {
      const isAllBlank =
        subjectResult.firstTest === null &&
        subjectResult.secondTest === null &&
        subjectResult.exam === null;

      if (isAllBlank) {
        const deleted = await prisma.result.deleteMany({
          where: {
            studentId: student.id,
            subjectId: subjectResult.subjectId,
            sessionId: data.sessionId,
          },
        });
        deletedCount += deleted.count;
        continue;
      }

      const calculation = calculateSubjectResult(
        subjectResult.firstTest,
        subjectResult.secondTest,
        subjectResult.exam
      );

      await prisma.result.upsert({
        where: {
          studentId_subjectId_sessionId: {
            studentId: student.id,
            subjectId: subjectResult.subjectId,
            sessionId: data.sessionId,
          },
        },
        update: {
          firstTest: subjectResult.firstTest,
          secondTest: subjectResult.secondTest,
          exam: subjectResult.exam,
          total: calculation.total,
          grade: calculation.grade,
          uploadedById: actorUserId,
        },
        create: {
          studentId: student.id,
          subjectId: subjectResult.subjectId,
          sessionId: data.sessionId,
          firstTest: subjectResult.firstTest,
          secondTest: subjectResult.secondTest,
          exam: subjectResult.exam,
          total: calculation.total,
          grade: calculation.grade,
          uploadedById: actorUserId,
        },
      });

      savedCount++;
    }

    const canEditHomeroom =
      isAdmin || teacherCanEditHomeroomFields(actor.teacher, student.class);

    if (savedCount === 0 && deletedCount === 0 && !canEditHomeroom) {
      return NextResponse.json(
        { error: "Please enter at least one subject score before saving." },
        { status: 400 }
      );
    }

    // ── Save or clear social behaviour (Admin or Homeroom Class Teacher only) ──
    if (canEditHomeroom && data.socialBehaviour) {
      const hasAnyRating = Object.values(data.socialBehaviour).some(
        (v) => v !== null
      );
      if (hasAnyRating) {
        const behaviourScores = calculateSocialBehaviourScore(
          data.socialBehaviour
        );
        await prisma.socialBehaviour.upsert({
          where: {
            studentId_sessionId: {
              studentId: student.id,
              sessionId: data.sessionId,
            },
          },
          update: {
            ...data.socialBehaviour,
            ...behaviourScores,
          },
          create: {
            studentId: student.id,
            sessionId: data.sessionId,
            ...data.socialBehaviour,
            ...behaviourScores,
          },
        });
      } else {
        await prisma.socialBehaviour.deleteMany({
          where: { studentId: student.id, sessionId: data.sessionId },
        });
      }
    }

    // ── Save or clear attendance (Admin or Homeroom Class Teacher only) ──
    if (canEditHomeroom && data.attendance) {
      const hasAnyAttendance = Object.values(data.attendance).some(
        (v) => v !== null && v !== ""
      );
      if (hasAnyAttendance) {
        await prisma.attendance.upsert({
          where: {
            studentId_sessionId: {
              studentId: student.id,
              sessionId: data.sessionId,
            },
          },
          update: data.attendance,
          create: {
            studentId: student.id,
            sessionId: data.sessionId,
            ...data.attendance,
          },
        });
      } else {
        await prisma.attendance.deleteMany({
          where: { studentId: student.id, sessionId: data.sessionId },
        });
      }
    }

    // ── Recompute ResultSummary across ALL saved subjects for this student & term ──
    const allStudentResults = await prisma.result.findMany({
      where: { studentId: student.id, sessionId: data.sessionId },
      select: { total: true },
    });

    const summary = calculateResultSummary(
      allStudentResults.map((r) => r.total)
    );

    const homeroomUpdates = canEditHomeroom
      ? {
          ...(data.noInClass !== undefined ? { noInClass: data.noInClass } : {}),
          ...(data.evaluation !== undefined ? { evaluation: data.evaluation } : {}),
          ...(data.classTeacherComment !== undefined
            ? { classTeacherComment: data.classTeacherComment }
            : {}),
        }
      : {};

    const adminUpdates = isAdmin
      ? {
          ...(data.nextTermFees !== undefined
            ? { nextTermFees: data.nextTermFees }
            : {}),
          ...(data.outstandingFees !== undefined
            ? { outstandingFees: data.outstandingFees }
            : {}),
          ...(data.books !== undefined ? { books: data.books } : {}),
          ...(data.nextTermBegins !== undefined
            ? { nextTermBegins: data.nextTermBegins }
            : {}),
          ...(data.headTeacherComment !== undefined
            ? { headTeacherComment: data.headTeacherComment }
            : {}),
          ...(data.parentName !== undefined ? { parentName: data.parentName } : {}),
        }
      : {};

    const resultSummaryRecord = await prisma.resultSummary.upsert({
      where: {
        studentId_sessionId: {
          studentId: student.id,
          sessionId: data.sessionId,
        },
      },
      update: {
        totalCumulative: summary.totalCumulative,
        totalScore: summary.totalScore,
        percentageAvg: summary.percentageAvg,
        remark: summary.remark,
        uploadedById: actorUserId,
        // Keep class snapshot fresh while session is active; preserve historical snapshot on closed sessions
        ...(session.isActive
          ? { studentClass: student.class, studentType: student.studentType }
          : {}),
        ...homeroomUpdates,
        ...adminUpdates,
      },
      create: {
        studentId: student.id,
        sessionId: data.sessionId,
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
          ? (data.classTeacherComment ?? null)
          : null,
        nextTermFees: isAdmin ? (data.nextTermFees ?? null) : null,
        outstandingFees: isAdmin ? (data.outstandingFees ?? null) : null,
        books: isAdmin ? (data.books ?? null) : null,
        nextTermBegins: isAdmin ? (data.nextTermBegins ?? null) : null,
        headTeacherComment: isAdmin ? (data.headTeacherComment ?? null) : null,
        parentName: isAdmin ? (data.parentName ?? null) : null,
      },
    });

    revalidateAllPortals(student.studentId);

    return NextResponse.json({
      success: true,
      message: "Student results saved successfully",
      student: `${student.firstName} ${student.lastName}`,
      summary: {
        subjectsProcessed: savedCount,
        subjectsCleared: deletedCount,
        totalSubjectsRecorded: allStudentResults.length,
        calculatedAverage: resultSummaryRecord.percentageAvg,
        systemRemark: resultSummaryRecord.remark,
      },
    });
  } catch (error) {
    console.error("Result Upload Error:", error);
    return NextResponse.json(
      { error: "Failed to save results. Please try again." },
      { status: 500 }
    );
  }
}
