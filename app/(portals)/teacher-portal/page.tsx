import { redirect } from "next/navigation";
import { getAuthenticatedTeacher } from "@/lib/teacher-auth";

export const dynamic = "force-dynamic";

export default async function TeacherPortalIndexPage() {
  const teacher = await getAuthenticatedTeacher();
  if (teacher) {
    redirect("/teacher-portal/dashboard");
  }
  redirect("/teacher-portal/login");
}
