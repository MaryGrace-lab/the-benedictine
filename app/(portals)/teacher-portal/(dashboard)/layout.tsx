import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedTeacher } from "@/lib/teacher-auth";
import { PortalShell, type PortalNavItem } from "@/components/portals/PortalShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Teacher Portal — The Benedictine Academy",
    template: "%s — Teacher Portal",
  },
  description: "Manage your assigned classes, subjects, and student results.",
};

const TEACHER_NAV: PortalNavItem[] = [
  { href: "/teacher-portal/dashboard", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/teacher-portal/students", label: "My Students", icon: "students" },
  { href: "/teacher-portal/results/upload", label: "Upload Results", icon: "upload", exact: true },
  { href: "/teacher-portal/results/bulk-upload", label: "Bulk Upload", icon: "bulk-upload", exact: true },
  { href: "/teacher-portal/results/edit", label: "Edit Results", icon: "edit-results", exact: true },
  { href: "/teacher-portal/settings", label: "Settings", icon: "settings", exact: true },
];

export default async function TeacherPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const teacher = await getAuthenticatedTeacher();
  if (!teacher) {
    redirect("/teacher-portal/login");
  }

  const badgeParts: string[] = [];
  if (teacher.homeroomClass) {
    badgeParts.push(`Form Teacher: ${teacher.homeroomClass}`);
  }
  if (teacher.assignments.length > 0) {
    badgeParts.push(
      `${teacher.assignedClasses.length} class${teacher.assignedClasses.length === 1 ? "" : "es"} · ${teacher.assignments.length} subject${teacher.assignments.length === 1 ? "" : "s"}`
    );
  }
  const userBadge =
    badgeParts.length > 0 ? badgeParts.join(" · ") : "No classes assigned yet";

  return (
    <PortalShell
      role="teacher"
      portalTitle="Teacher Portal"
      userName={teacher.name}
      userBadge={userBadge}
      navItems={TEACHER_NAV}
    >
      {children}
    </PortalShell>
  );
}
