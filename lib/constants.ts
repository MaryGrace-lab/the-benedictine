// lib/constants.ts
// Shared school constants, public-page animation constants, and formatting helpers

import type React from "react";
import { Users, GraduationCap, UserCheck, BookOpen } from "lucide-react";

export const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5 },
  }),
};

export const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  users: Users,
  graduationCap: GraduationCap,
  userCheck: UserCheck,
  bookOpen: BookOpen,
};

export const SCHOOL_CLASSES = [
  "JSS 1",
  "JSS 2",
  "JSS 3",
  "SSS 1",
  "SSS 2",
  "SSS 3",
] as const;

export type SchoolClass = (typeof SCHOOL_CLASSES)[number];

export const STUDENT_STREAMS = ["SCIENCE", "ART", "COMMERCIAL"] as const;
export type StudentStream = (typeof STUDENT_STREAMS)[number];

export const TERMS = ["FIRST", "SECOND", "THIRD"] as const;
export type TermValue = (typeof TERMS)[number];

export const EVALUATIONS = [
  "EXCELLENT",
  "GOOD",
  "AVERAGE",
  "BELOW_AVERAGE",
  "POOR",
] as const;
export type EvaluationValue = (typeof EVALUATIONS)[number];

export function getClassLevel(className: string): "JSS" | "SSS" {
  return className.toUpperCase().startsWith("SSS") ? "SSS" : "JSS";
}

export function requiresStream(className: string): boolean {
  return className === "SSS 2" || className === "SSS 3";
}

export function formatTerm(term?: string | null): string {
  switch (term) {
    case "FIRST":
      return "First Term";
    case "SECOND":
      return "Second Term";
    case "THIRD":
      return "Third Term";
    default:
      return term ? term.replace(/_/g, " ") : "—";
  }
}

export function formatEvaluation(evaluation?: string | null): string {
  switch (evaluation) {
    case "EXCELLENT":
      return "Excellent";
    case "GOOD":
      return "Good";
    case "AVERAGE":
      return "Average";
    case "BELOW_AVERAGE":
      return "Below Average";
    case "POOR":
      return "Poor";
    default:
      return "—";
  }
}

export function formatStream(stream?: string | null): string {
  switch (stream) {
    case "SCIENCE":
      return "Science";
    case "ART":
      return "Art";
    case "COMMERCIAL":
      return "Commercial";
    default:
      return "General";
  }
}

export function formatScore(value: number | null | undefined, suffix = ""): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return `${Number.isInteger(value) ? value : value.toFixed(1)}${suffix}`;
}
