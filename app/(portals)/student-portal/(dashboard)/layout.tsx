import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getAuthenticatedStudent } from "@/lib/teacher-auth";
import { PortalShell, type PortalNavItem } from "@/components/portals/PortalShell";
import InactivityLogout from "@/components/ui/InactivityLogout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Student Portal — The Benedictine Academy",
    template: "%s — Student Portal",
  },
  description: "View your academic results, report cards, profile, and account settings.",
};

const STUDENT_NAV: PortalNavItem[] = [
  { href: "/student-portal/dashboard", label: "Dashboard", icon: "dashboard", exact: true, group: "Overview" },
  { href: "/student-portal/results", label: "My Results", icon: "results", group: "Academics" },
  { href: "/student-portal/profile", label: "My Profile", icon: "profile", exact: true, group: "Account" },
  { href: "/student-portal/settings", label: "Settings", icon: "settings", exact: true, group: "Account" },
];

export default async function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [student, cookieStore] = await Promise.all([
    getAuthenticatedStudent(),
    cookies(),
  ]);

  if (!student) {
    redirect("/student-portal/login");
  }

  return (
    <>
      <InactivityLogout />
      <PortalShell
        role="student"
        portalTitle="Student Portal"
        userName={`${student.firstName} ${student.lastName}`}
        userBadge={`${student.class} · ${student.studentId}`}
        sidebarState={cookieStore.get("sidebar_state")?.value}
        navItems={STUDENT_NAV}
      >
        {children}
      </PortalShell>
    </>
  );
}
