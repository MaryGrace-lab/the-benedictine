// Server Component — static layout with nested interactive client leaves
import React from "react";
import { Shield, Lock, Palette } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ChangePasswordForm from "@/components/ui/ChangePasswordForm";
import { ThemeToggle } from "@/components/portals/ThemeToggle";

export default function SettingsClient({
  adminName,
  adminEmail,
}: {
  adminName: string;
  adminEmail: string;
}) {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Admin Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your administrator password, appearance preferences, and
          account security.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Administrator Account
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground uppercase font-medium">
              Full Name
            </p>
            <p className="font-semibold text-foreground mt-0.5">{adminName}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase font-medium">
              Email Address
            </p>
            <p className="font-semibold text-foreground mt-0.5">{adminEmail}</p>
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
              Switch between Light, Dark, or System color themes. Report cards
              always print in crisp Light mode.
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
            Use at least 8 characters with uppercase, lowercase, and numbers.
            You will be signed out after updating your password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm role="admin" redirectTo="/admin-portal/login" />
        </CardContent>
      </Card>
    </div>
  );
}
