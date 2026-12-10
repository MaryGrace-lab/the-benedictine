import { redirect } from "next/navigation";
import { getTeacherFromSession } from "@/lib/jwt";

export const dynamic = "force-dynamic";

export default async function TeacherPortalIndexPage() {
  const session = await getTeacherFromSession();
  if (session) {
    redirect("/teacher-portal/dashboard");
  }
  redirect("/teacher-portal/login");
}
