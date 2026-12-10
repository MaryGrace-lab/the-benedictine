import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import CreateStudentForm from "./CreateStudentForm";

export const dynamic = "force-dynamic";

export default async function CreateStudentPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  return <CreateStudentForm />;
}
