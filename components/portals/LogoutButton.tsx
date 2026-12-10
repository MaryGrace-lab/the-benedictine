"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

interface LogoutButtonProps {
  role?: "admin" | "teacher" | "student";
  /** Legacy prop alias for backward compatibility */
  type?: "admin" | "teacher" | "student";
  showIcon?: boolean;
  collapsed?: boolean;
  className?: string;
}

export function LogoutButton({
  role,
  type,
  collapsed = false,
  className,
}: LogoutButtonProps) {
  const effectiveRole = role ?? type ?? "student";
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${effectiveRole}-logout`, {
        method: "POST",
      });
      if (!res.ok) {
        throw new Error("Logout failed");
      }
      toast.success("Signed out successfully");
      router.push(`/${effectiveRole}-portal/login`);
      router.refresh();
    } catch {
      toast.error("Failed to sign out. Please try again.");
      setLoading(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "default"}
          className={cn(
            "text-destructive hover:text-destructive hover:bg-destructive/10",
            !collapsed && "w-full justify-start gap-2.5",
            className
          )}
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of your portal?</AlertDialogTitle>
          <AlertDialogDescription>
            You will be signed out of the {effectiveRole} portal and redirected
            to the login page.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleLogout();
            }}
            disabled={loading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing out...
              </>
            ) : (
              "Sign Out"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default LogoutButton;
