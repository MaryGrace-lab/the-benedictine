// app/api/auth/verify-pin/route.ts
// Verify Student PIN — Rate-limited to 3 failed attempts per 15 minutes per student.
// Validates input and PIN existence before consuming rate-limit quota; only failed
// attempts consume quota so legitimate unlocks never lock out students.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStudentFromSession, setResultsUnlockSession } from "@/lib/jwt";
import { verifyStudentPin } from "@/lib/auth";
import { pinRatelimit } from "@/lib/pin-ratelimit";

export async function POST(req: Request) {
  try {
    const studentId = await getStudentFromSession();
    if (!studentId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const pin =
      typeof body === "object" && body !== null && "pin" in body
        ? (body as { pin?: unknown }).pin
        : undefined;

    if (!pin || typeof pin !== "string" || pin.trim().length === 0) {
      return NextResponse.json({ error: "PIN is required" }, { status: 400 });
    }

    const student = await prisma.student.findUnique({
      where: { studentId },
      select: { id: true, pin: true },
    });

    if (!student || !student.pin) {
      return NextResponse.json(
        { error: "No PIN configured. Please contact the school office." },
        { status: 404 }
      );
    }

    // Check current lockout status before testing the PIN (without consuming quota on success)
    if (pinRatelimit) {
      try {
        const status = await pinRatelimit.getRemaining(studentId);
        if (status.remaining <= 0) {
          const minutesLeft = Math.max(
            1,
            Math.ceil((status.reset - Date.now()) / 60000)
          );
          return NextResponse.json(
            {
              error: `Too many incorrect attempts. Please try again in ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"}.`,
              attemptsRemaining: 0,
            },
            {
              status: 429,
              headers: {
                "Retry-After": String(
                  Math.max(1, Math.ceil((status.reset - Date.now()) / 1000))
                ),
              },
            }
          );
        }
      } catch (error) {
        console.error("PIN rate limiter unavailable:", error);
        if (process.env.NODE_ENV === "production") {
          return NextResponse.json(
            { error: "Verification temporarily unavailable. Please try again later." },
            { status: 503 }
          );
        }
      }
    }

    const valid = await verifyStudentPin(pin.trim(), student.pin);
    if (!valid) {
      let attemptsRemaining: number | undefined;
      if (pinRatelimit) {
        try {
          const { success, limit, remaining, reset } =
            await pinRatelimit.limit(studentId);
          attemptsRemaining = Math.max(0, remaining);
          if (!success) {
            const minutesLeft = Math.max(
              1,
              Math.ceil((reset - Date.now()) / 60000)
            );
            return NextResponse.json(
              {
                error: `Too many incorrect attempts. Please try again in ${minutesLeft} minute${minutesLeft === 1 ? "" : "s"}.`,
                attemptsRemaining: 0,
              },
              {
                status: 429,
                headers: {
                  "X-RateLimit-Limit": String(limit),
                  "X-RateLimit-Remaining": "0",
                  "Retry-After": String(
                    Math.max(1, Math.ceil((reset - Date.now()) / 1000))
                  ),
                },
              }
            );
          }
        } catch (error) {
          console.error("PIN rate limiter increment error:", error);
        }
      }

      return NextResponse.json(
        {
          error:
            attemptsRemaining !== undefined && attemptsRemaining > 0
              ? `Incorrect PIN. ${attemptsRemaining} attempt${attemptsRemaining === 1 ? "" : "s"} remaining.`
              : attemptsRemaining === 0
                ? "Incorrect PIN. Too many failed attempts — please try again in 15 minutes."
                : "Incorrect PIN",
          ...(attemptsRemaining !== undefined ? { attemptsRemaining } : {}),
        },
        { status: 401 }
      );
    }

    await setResultsUnlockSession(studentId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PIN verification error:", error);
    return NextResponse.json({ error: "Failed to verify PIN" }, { status: 500 });
  }
}
