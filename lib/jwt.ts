// lib/jwt.ts
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

if (!process.env.JWT_SECRET) {
  throw new Error("CRITICAL FAILURE: JWT_SECRET environment variable is missing.");
}

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24, // 24 hours
  path: "/",
};

export interface VerifiedAuthPayload {
  userId: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  assignedClass?: string | null;
  purpose?: string;
}

// ── Core Verification Helper (strictly validates shape and rejects scoped tokens) ──

export async function getPayloadFromToken(
  token: string
): Promise<VerifiedAuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.userId !== "string" ||
      !payload.userId ||
      (payload.role !== "ADMIN" &&
        payload.role !== "TEACHER" &&
        payload.role !== "STUDENT")
    ) {
      return null;
    }
    // Reject purpose-scoped tokens (e.g. results-unlock) from being used as auth tokens
    if (typeof payload.purpose === "string" && payload.purpose.length > 0) {
      return null;
    }
    return {
      userId: payload.userId,
      role: payload.role,
      assignedClass:
        typeof payload.assignedClass === "string" ? payload.assignedClass : null,
    };
  } catch {
    return null;
  }
}

// ── Student Token Helpers ──

export async function createStudentToken(studentId: string): Promise<string> {
  return new SignJWT({ userId: studentId, role: "STUDENT" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("24h")
    .setIssuedAt()
    .sign(secret);
}

export async function verifyStudentToken(
  token: string
): Promise<{ userId: string; role: "STUDENT" } | null> {
  const payload = await getPayloadFromToken(token);
  if (!payload || payload.role !== "STUDENT") return null;
  return { userId: payload.userId, role: "STUDENT" };
}

export async function setStudentSession(studentId: string) {
  const token = await createStudentToken(studentId);
  const cookieStore = await cookies();
  cookieStore.set("student-token", token, COOKIE_OPTIONS);
}

export async function getStudentFromSession(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("student-token")?.value;
  if (!token) return null;
  const payload = await verifyStudentToken(token);
  return payload?.userId ?? null;
}

export async function clearStudentSession() {
  const cookieStore = await cookies();
  cookieStore.set("student-token", "", { ...COOKIE_OPTIONS, maxAge: 0 });
}

// ── Admin Token Helpers ──

async function createAdminToken(
  userId: string,
  role: "ADMIN" = "ADMIN",
  assignedClass?: string | null
): Promise<string> {
  return new SignJWT({ userId, role, assignedClass: assignedClass ?? null })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("24h")
    .setIssuedAt()
    .sign(secret);
}

export async function setAdminSession(
  userId: string,
  role: string,
  assignedClass?: string | null
) {
  if (role !== "ADMIN") {
    throw new Error("Attempted to create admin session for non-ADMIN role");
  }
  const token = await createAdminToken(userId, "ADMIN", assignedClass);
  const cookieStore = await cookies();
  cookieStore.set("admin-token", token, COOKIE_OPTIONS);
}

export async function getAdminFromSession(): Promise<{
  userId: string;
  role: "ADMIN";
  assignedClass?: string | null;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin-token")?.value;
  if (!token) return null;

  const payload = await getPayloadFromToken(token);
  if (!payload || payload.role !== "ADMIN") return null;

  return {
    userId: payload.userId,
    role: "ADMIN",
    assignedClass: payload.assignedClass ?? null,
  };
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set("admin-token", "", { ...COOKIE_OPTIONS, maxAge: 0 });
}

// ── Teacher Token Helpers ──

export async function createTeacherToken(
  userId: string,
  assignedClass?: string | null
): Promise<string> {
  return new SignJWT({
    userId,
    role: "TEACHER",
    assignedClass: assignedClass ?? null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("24h")
    .setIssuedAt()
    .sign(secret);
}

export async function setTeacherSession(
  userId: string,
  assignedClass?: string | null
) {
  const token = await createTeacherToken(userId, assignedClass);
  const cookieStore = await cookies();
  cookieStore.set("teacher-token", token, COOKIE_OPTIONS);
}

export async function getTeacherFromSession(): Promise<{
  userId: string;
  role: "TEACHER";
  assignedClass: string | null;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("teacher-token")?.value;
  if (!token) return null;

  const payload = await getPayloadFromToken(token);
  if (!payload || payload.role !== "TEACHER") return null;

  return {
    userId: payload.userId,
    role: "TEACHER",
    assignedClass: payload.assignedClass ?? null,
  };
}

export async function clearTeacherSession() {
  const cookieStore = await cookies();
  cookieStore.set("teacher-token", "", { ...COOKIE_OPTIONS, maxAge: 0 });
}

// ──────────────────────────────────────────────
// Results Unlock Session (PIN gate for viewing results)
// ──────────────────────────────────────────────

export async function setResultsUnlockSession(studentId: string) {
  const token = await new SignJWT({
    userId: studentId,
    purpose: "results-unlock",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30m")
    .setIssuedAt()
    .sign(secret);
  const cookieStore = await cookies();
  cookieStore.set("results-unlock", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 30,
    path: "/",
  });
}

export async function hasResultsUnlock(studentId: string): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get("results-unlock")?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    return payload.userId === studentId && payload.purpose === "results-unlock";
  } catch {
    return false;
  }
}

export async function clearResultsUnlockSession() {
  const cookieStore = await cookies();
  cookieStore.set("results-unlock", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
}
