import { redirect } from "next/navigation";
import { getAuthenticatedTeacher } from "@/lib/teacher-auth";
import { GraduationCap, Lock, Palette } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ChangePasswordForm from "@/components/ui/ChangePasswordForm";
import { ThemeToggle } from "@/components/portals/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function TeacherSettingsPage() {
  const teacher = await getAuthenticatedTeacher();
  if (!teacher) redirect("/teacher-portal/login");

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Teacher Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          View your assigned classes and subjects, manage appearance, and update
          your account password.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-primary" />
            Faculty Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase font-medium">
                Full Name
              </p>
              <p className="font-semibold text-foreground mt-0.5">
                {teacher.name}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase font-medium">
                Email Address
              </p>
              <p className="font-semibold text-foreground mt-0.5">
                {teacher.email}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground uppercase font-medium">
              Assigned Scope
            </p>
            <div className="flex flex-wrap gap-1.5">
              {teacher.homeroomClass && (
                <Badge variant="success">
                  Form Teacher: {teacher.homeroomClass}
                </Badge>
              )}
              {teacher.assignments.map((a) => (
                <Badge key={a.id} variant="secondary">
                  {a.className}: {a.subjectName}
                </Badge>
              ))}
              {!teacher.homeroomClass && teacher.assignments.length === 0 && (
                <span className="text-xs text-muted-foreground">
                  No assignments configured yet.
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />
              Appearance
            </CardTitle>
            <CardDescription>
              Choose Light, Dark, or System color theme.
            </CardDescription>
          </div>
          <ThemeToggle />
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            Change Password
          </CardTitle>
          <CardDescription>
            Update your portal login password. You will be signed out after
            saving.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm
            role="teacher"
            redirectTo="/teacher-portal/login"
          />
        </CardContent>
      </Card>
    </div>
  );
}
