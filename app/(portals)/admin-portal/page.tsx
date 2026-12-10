import { redirect } from "next/navigation";
import { getAdminFromSession } from "@/lib/jwt";

export const dynamic = "force-dynamic";

export default async function AdminPortalIndexPage() {
  const session = await getAdminFromSession();
  if (session) {
    redirect("/admin-portal/dashboard");
  }
  redirect("/admin-portal/login");
}
