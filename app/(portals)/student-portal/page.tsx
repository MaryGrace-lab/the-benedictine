import { redirect } from "next/navigation";
import { getStudentFromSession } from "@/lib/jwt";

export const dynamic = "force-dynamic";

export default async function StudentPortalIndexPage() {
  const studentId = await getStudentFromSession();
  if (studentId) {
    redirect("/student-portal/dashboard");
  }
  redirect("/student-portal/login");
}
