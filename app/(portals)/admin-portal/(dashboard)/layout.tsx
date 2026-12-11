import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { PortalShell, type PortalNavItem } from "@/components/portals/PortalShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin Portal — The Benedictine Academy",
    template: "%s — Admin Portal",
  },
  description: "School administration, student records, and result management.",
};

const ADMIN_NAV: PortalNavItem[] = [
  { href: "/admin-portal/dashboard", label: "Dashboard", icon: "dashboard", exact: true, group: "Overview" },
  { href: "/admin-portal/students", label: "Students", icon: "students", group: "Students" },
  { href: "/admin-portal/students/create", label: "Add Students", icon: "add-student", exact: true, group: "Students" },
  { href: "/admin-portal/results/upload", label: "Upload Results", icon: "upload", exact: true, group: "Results" },
  { href: "/admin-portal/results/bulk-upload", label: "Bulk Results", icon: "bulk-upload", exact: true, group: "Results" },
  { href: "/admin-portal/results/edit", label: "Edit Results", icon: "edit-results", exact: true, group: "Results" },
  { href: "/admin-portal/sessions", label: "Sessions", icon: "sessions", exact: true, group: "Administration" },
  { href: "/admin-portal/subjects", label: "Subjects", icon: "subjects", exact: true, group: "Administration" },
  { href: "/admin-portal/teachers", label: "Teachers", icon: "teachers", exact: true, group: "Administration" },
  { href: "/admin-portal/admission", label: "Admissions", icon: "admissions", group: "Administration" },
  { href: "/admin-portal/settings", label: "Settings", icon: "settings", exact: true, group: "Account" },
];

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  return (
    <PortalShell
      role="admin"
      portalTitle="Admin Portal"
      userName={admin.name}
      userBadge="Administrator"
      sidebarState={(await cookies()).get("sidebar_state")?.value}
      navItems={ADMIN_NAV}
    >
      {children}
    </PortalShell>
  );
}
