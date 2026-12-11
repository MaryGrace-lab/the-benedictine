import { NextResponse } from "next/server";
import { clearStudentSession, clearResultsUnlockSession } from "@/lib/jwt";

export async function POST() {
  await Promise.all([clearStudentSession(), clearResultsUnlockSession()]);
  return NextResponse.json({ success: true });
}
