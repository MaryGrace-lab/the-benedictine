// app/api/auth/change-password/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { validatePasswordStrength } from "@/lib/auth";
import {
  clearAdminSession,
  clearTeacherSession,
} from "@/lib/jwt";
import {
  getAuthenticatedAdmin,
  getAuthenticatedTeacher,
} from "@/lib/teacher-auth";
import { verifyCsrfToken } from "@/lib/csrf";

export async function POST(req: Request) {
  const csrfToken = req.headers.get("x-csrf-token");
  if (!csrfToken || !(await verifyCsrfToken(csrfToken))) {
    return NextResponse.json(
      { error: "Invalid security token" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { currentPassword, newPassword, role } = body;

    // Students may not change their own password; the school manages it.
    if (role === "student") {
      return NextResponse.json(
        {
          error:
            "Students cannot change their password. Please contact the school office.",
        },
        { status: 403 }
      );
    }

    if (!currentPassword || !newPassword || !role) {
      return NextResponse.json(
        { error: "Current password, new password, and role are required" },
        { status: 400 }
      );
    }

    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
      return NextResponse.json(
        { error: "Invalid input format" },
        { status: 400 }
      );
    }

    const trimmedCurrent = currentPassword.trim();
    const trimmedNew = newPassword.trim();

    if (!trimmedCurrent || !trimmedNew) {
      return NextResponse.json(
        { error: "Passwords cannot be empty" },
        { status: 400 }
      );
    }

    if (trimmedNew.length > 72) {
      return NextResponse.json(
        { error: "Password must be 72 characters or fewer" },
        { status: 400 }
      );
    }

    const strengthCheck = validatePasswordStrength(trimmedNew);
    if (!strengthCheck.valid) {
      return NextResponse.json(
        { error: strengthCheck.message },
        { status: 400 }
      );
    }

    if (trimmedCurrent === trimmedNew) {
      return NextResponse.json(
        { error: "New password must be different from current password" },
        { status: 400 }
      );
    }

    // ── Admin Password Change (DB-verified live role) ──
    if (role === "admin") {
      const admin = await getAuthenticatedAdmin();
      if (!admin) {
        return NextResponse.json(
          { error: "Not authenticated" },
          { status: 401 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { id: admin.userId },
        select: { id: true, role: true, password: true },
      });

      if (!user || user.role !== "ADMIN") {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const isValid = await bcrypt.compare(trimmedCurrent, user.password);
      if (!isValid) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 401 }
        );
      }

      const hashedNewPassword = await bcrypt.hash(trimmedNew, 10);
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedNewPassword },
      });

      // Clear session cookie server-side immediately
      await clearAdminSession();

      return NextResponse.json({
        success: true,
        message: "Password changed successfully. Please login with your new password.",
      });
    }

    // ── Teacher Password Change (DB-verified live role) ──
    if (role === "teacher") {
      const teacher = await getAuthenticatedTeacher();
      if (!teacher) {
        return NextResponse.json(
          { error: "Not authenticated" },
          { status: 401 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { id: teacher.userId },
        select: { id: true, role: true, password: true },
      });

      if (!user || user.role !== "TEACHER") {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const isValid = await bcrypt.compare(trimmedCurrent, user.password);
      if (!isValid) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 401 }
        );
      }

      const hashedNewPassword = await bcrypt.hash(trimmedNew, 10);
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedNewPassword },
      });

      // Clear session cookie server-side immediately
      await clearTeacherSession();

      return NextResponse.json({
        success: true,
        message: "Password changed successfully. Please login with your new password.",
      });
    }

    return NextResponse.json(
      { error: "Invalid role specified" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Password change error:", error);
    return NextResponse.json(
      { error: "Failed to change password" },
      { status: 500 }
    );
  }
}
