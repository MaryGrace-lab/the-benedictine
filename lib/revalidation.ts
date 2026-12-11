// lib/revalidation.ts
// Centralized Next.js App Router path revalidation for instant cross-portal freshness

import { revalidatePath } from "next/cache";

export function revalidateStudentPortal(studentId?: string) {
  revalidatePath("/student-portal/dashboard");
  revalidatePath("/student-portal/results");
  revalidatePath("/student-portal/profile");
  if (studentId) {
    revalidatePath(`/admin-portal/students/${studentId}`);
    revalidatePath(`/teacher-portal/students/${studentId}`);
  }
}

export function revalidateTeacherPortal() {
  revalidatePath("/teacher-portal/dashboard");
  revalidatePath("/teacher-portal/students");
  revalidatePath("/teacher-portal/students/[...studentId]", "page");
  revalidatePath("/teacher-portal/results/upload");
  revalidatePath("/teacher-portal/results/bulk-upload");
  revalidatePath("/teacher-portal/results/edit");
}

export function revalidateAdminPortal() {
  revalidatePath("/admin-portal/dashboard");
  revalidatePath("/admin-portal/students");
  revalidatePath("/admin-portal/students/[...studentId]", "page");
  revalidatePath("/admin-portal/teachers");
  revalidatePath("/admin-portal/subjects");
  revalidatePath("/admin-portal/sessions");
  revalidatePath("/admin-portal/admission");
  revalidatePath("/admin-portal/results/upload");
  revalidatePath("/admin-portal/results/bulk-upload");
  revalidatePath("/admin-portal/results/edit");
}

export function revalidateAllPortals(studentId?: string) {
  revalidateAdminPortal();
  revalidateTeacherPortal();
  revalidateStudentPortal(studentId);
}
