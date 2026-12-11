import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";

export const dynamic = "force-dynamic";

export default async function AdminPortalIndexPage() {
  const admin = await getAuthenticatedAdmin();
  if (admin) {
    redirect("/admin-portal/dashboard");
  }
  redirect("/admin-portal/login");
}
