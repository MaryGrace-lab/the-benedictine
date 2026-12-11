import { redirect } from "next/navigation";
import { getAuthenticatedStudent } from "@/lib/teacher-auth";

export const dynamic = "force-dynamic";

export default async function StudentPortalIndexPage() {
  const student = await getAuthenticatedStudent();
  if (student) {
    redirect("/student-portal/dashboard");
  }
  redirect("/student-portal/login");
}
