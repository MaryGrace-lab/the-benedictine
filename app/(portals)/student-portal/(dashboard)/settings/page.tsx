import { redirect } from "next/navigation";
import { getStudentFromSession } from "@/lib/jwt";
import { Lock, Palette, ShieldCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ChangePasswordForm from "@/components/ui/ChangePasswordForm";
import { ThemeToggle } from "@/components/portals/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function StudentSettingsPage() {
  const sessionStudentId = await getStudentFromSession();
  if (!sessionStudentId) {
    redirect("/student-portal/login");
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Account Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Personalize your display theme and keep your student portal password
          secure.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />
              Appearance
            </CardTitle>
            <CardDescription>
              Switch between Light, Dark, or System themes. Report cards always
              render cleanly in Light mode for printing.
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
            Choose a strong password with at least 8 characters, including
            uppercase, lowercase, and numbers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm
            role="student"
            redirectTo="/student-portal/login"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Security Notice
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs sm:text-sm text-muted-foreground space-y-1.5">
          <p>
            For your safety, the Student Portal automatically signs out after 15
            minutes of inactivity.
          </p>
          <p>
            Never share your Card ID, Password, or Result PIN with anyone
            outside your family.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
