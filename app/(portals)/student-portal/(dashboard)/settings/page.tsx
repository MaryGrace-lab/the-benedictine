import { redirect } from "next/navigation";
import { getStudentFromSession } from "@/lib/jwt";
import { Palette, ShieldCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
          Personalize your display theme and keep your student portal account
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
          <p>
            Passwords and PINs are managed by the school. If you forget your
            password or PIN, please contact the school office.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
