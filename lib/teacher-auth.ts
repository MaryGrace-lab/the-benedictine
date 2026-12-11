// lib/teacher-auth.ts
// Database-verified Teacher & Admin authorization helpers.
// Never trusts stale JWT assignedClass claims — always loads live DB assignments.

import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { isSss1Class, SSS1_STREAM } from "@/lib/subjects";
import {
  getAdminFromSession,
  getStudentFromSession,
  getTeacherFromSession,
} from "@/lib/jwt";

export interface TeacherScope {
  userId: string;
  name: string;
  email: string;
  /** Optional Homeroom / Class Teacher class (grants attendance, behaviour & class comment rights) */
  homeroomClass: string | null;
  /** Explicit (className, subjectId) subject assignments */
  assignments: {
    id: string;
    className: string;
    subjectId: string;
    subjectName: string;
    subjectLevel: string;
    subjectStream: string | null;
  }[];
  /** All distinct classes this teacher is authorized to view/work with */
  assignedClasses: string[];
  /** True if teacher has explicit TeacherAssignment rows; false if legacy homeroom-only */
  hasExplicitSubjectAssignments: boolean;
}

export const getAuthenticatedTeacher = cache(
  async (): Promise<TeacherScope | null> => {
    const session = await getTeacherFromSession();
    if (!session) return null;

    const teacher = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        assignedClass: true,
        assignments: {
          include: {
            subject: {
              select: { id: true, name: true, level: true, stream: true },
            },
          },
          orderBy: [{ className: "asc" }, { subject: { name: "asc" } }],
        },
      },
    });

    if (!teacher || teacher.role !== "TEACHER") {
      return null;
    }

    const classSet = new Set<string>();
    if (teacher.assignedClass) classSet.add(teacher.assignedClass);
    for (const a of teacher.assignments) {
      classSet.add(a.className);
    }

    return {
      userId: teacher.id,
      name: teacher.name,
      email: teacher.email,
      homeroomClass: teacher.assignedClass,
      assignments: teacher.assignments.map((a) => ({
        id: a.id,
        className: a.className,
        subjectId: a.subjectId,
        subjectName: a.subject.name,
        subjectLevel: a.subject.level,
        subjectStream: a.subject.stream,
      })),
      assignedClasses: Array.from(classSet).sort(),
      hasExplicitSubjectAssignments: teacher.assignments.length > 0,
    };
  }
);

export const getAuthenticatedAdmin = cache(
  async (): Promise<{
    userId: string;
    name: string;
    email: string;
    role: "ADMIN";
  } | null> => {
    const session = await getAdminFromSession();
    if (!session) return null;

    const admin = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!admin || admin.role !== "ADMIN") {
      return null;
    }

    return {
      userId: admin.id,
      name: admin.name,
      email: admin.email,
      role: "ADMIN",
    };
  }
);

export interface AuthenticatedStudent {
  id: string;
  studentId: string;
  schoolId: string | null;
  firstName: string;
  lastName: string;
  class: string;
  studentType: string | null;
  gender: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  createdAt: Date;
}

export const getAuthenticatedStudent = cache(
  async (): Promise<AuthenticatedStudent | null> => {
    const sessionStudentId = await getStudentFromSession();
    if (!sessionStudentId) return null;

    const student = await prisma.student.findUnique({
      where: { studentId: sessionStudentId },
      select: {
        id: true,
        studentId: true,
        schoolId: true,
        firstName: true,
        lastName: true,
        class: true,
        studentType: true,
        gender: true,
        guardianName: true,
        guardianPhone: true,
        createdAt: true,
      },
    });

    return student ?? null;
  }
);

export type PortalStaffActor =
  | { kind: "ADMIN"; userId: string; name: string; email: string }
  | { kind: "TEACHER"; teacher: TeacherScope };

/**
 * Resolves the active Admin or Teacher actor.
 * - When `preferRole` is explicitly specified ("ADMIN" or "TEACHER"), resolves
 *   STRICTLY that role so an expired Teacher cookie never escalates to an Admin
 *   session (and an expired Admin cookie never downgrades to a Teacher session).
 * - When `preferRole` is omitted, checks Admin before Teacher.
 */
export async function resolveStaffActor(
  preferRole?: "ADMIN" | "TEACHER"
): Promise<PortalStaffActor | null> {
  if (preferRole === "TEACHER") {
    const teacher = await getAuthenticatedTeacher();
    return teacher ? { kind: "TEACHER", teacher } : null;
  }

  if (preferRole === "ADMIN") {
    const admin = await getAuthenticatedAdmin();
    return admin ? { kind: "ADMIN", ...admin } : null;
  }

  const admin = await getAuthenticatedAdmin();
  if (admin) return { kind: "ADMIN", ...admin };

  const teacher = await getAuthenticatedTeacher();
  if (teacher) return { kind: "TEACHER", teacher };

  return null;
}

/** Whether a teacher can view/access a student in `studentClass` */
export function teacherCanAccessClass(
  teacher: TeacherScope,
  studentClass: string
): boolean {
  return teacher.assignedClasses.includes(studentClass);
}

/** Whether a teacher is the Homeroom/Class Teacher for `studentClass` (attendance, behaviour, class comment) */
export function teacherCanEditHomeroomFields(
  teacher: TeacherScope,
  studentClass: string
): boolean {
  return teacher.homeroomClass !== null && teacher.homeroomClass === studentClass;
}

/**
 * Returns the set of subjectIds a teacher is authorized to upload/edit for `studentClass`.
 * - If the teacher has explicit TeacherAssignment rows, returns strictly the assigned subjectIds for `studentClass`.
 * - If the teacher has NO TeacherAssignment rows at all (legacy homeroom-only), returns `null` when
 *   `teacher.homeroomClass === studentClass` (meaning all subjects valid for that student's level/stream),
 *   or an empty Set otherwise.
 */
export function getTeacherAllowedSubjectIds(
  teacher: TeacherScope,
  studentClass: string
): Set<string> | null {
  if (teacher.hasExplicitSubjectAssignments) {
    return new Set(
      teacher.assignments
        .filter((a) => a.className === studentClass)
        .map((a) => a.subjectId)
    );
  }
  if (teacher.homeroomClass === studentClass) {
    return null; // legacy homeroom fallback: all valid subjects for the student's class/stream
  }
  return new Set();
}

/** Validates whether a subject belongs to a student's class level & stream */
export function isSubjectValidForStudent(
  subject: { level: string; stream: string | null },
  studentClass: string,
  studentType: string | null,
  options?: { allowLegacySss1?: boolean }
): boolean {
  const isSSS = studentClass.trim().toUpperCase().startsWith("SS");
  const expectedLevel = isSSS ? "SSS" : "JSS";
  if (subject.level !== expectedLevel) return false;

  if (!isSSS) return true;

  // SSS 1 uses the SSS 1 subject group ("SSS1"); legacy rows remain valid only for historical records
  if (isSss1Class(studentClass)) {
    return options?.allowLegacySss1 ? true : subject.stream === SSS1_STREAM;
  }

  // SSS 1 catalogue subjects are never valid for SSS 2 / SSS 3
  if (subject.stream === SSS1_STREAM) return false;

  // For SSS 2 / SSS 3 with a declared stream, allow ALL + matching stream
  if (studentType) {
    return subject.stream === "ALL" || subject.stream === studentType;
  }

  return true;
}
