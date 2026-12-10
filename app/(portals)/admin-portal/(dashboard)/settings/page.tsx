import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  return <SettingsClient adminName={admin.name} adminEmail={admin.email} />;
}
