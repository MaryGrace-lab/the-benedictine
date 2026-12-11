// lib/grading.ts
// ──────────────────────────────────────────────
// Academic Grading Utilities
// Handles grade calculation based on percentage
// as defined in the school's result sheet:
//   A - Distinction (90%+)
//   B - Credit     (70%+)
//   C - Pass       (50%+)
//   F - Fail       (Below 50%)
// ──────────────────────────────────────────────

type Grade = "A" | "B" | "C" | "F";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const GradeLabel: Record<Grade, string> = {
  A: "Distinction",
  B: "Credit",
  C: "Pass",
  F: "Fail",
};

export function calculateGrade(percentage: number): Grade {
  if (percentage >= 90) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 50) return "C";
  return "F";
}

export function calculateRemark(percentage: number): string {
  if (percentage >= 90) return "An excellent result. Keep it up!";
  if (percentage >= 70) return "A very good performance.";
  if (percentage >= 50) return "A satisfactory result. Can do better.";
  return "Needs significant improvement.";
}

/**
 * Calculate total and grade for a single subject.
 * Returns nulls if any component is missing to avoid prematurely assigning an 'F' grade.
 */
export function calculateSubjectResult(
  firstTest: number | null,
  secondTest: number | null,
  exam: number | null
): {
  total: number | null;
  percentage: number | null;
  grade: Grade | null;
  remark: string;
} {
  if (firstTest === null || secondTest === null || exam === null) {
    return {
      total: null,
      percentage: null,
      grade: null,
      remark: "Incomplete",
    };
  }

  const total = round2(firstTest + secondTest + exam);
  const percentage = total;
  const grade = calculateGrade(percentage);
  const remark = calculateRemark(percentage);

  return { total, percentage, grade, remark };
}

/**
 * Calculate overall result summary (for ResultSummary model).
 * Returns null numeric stats when 0 subjects are finalized so mid-term/incomplete
 * scores never render as 0% / Grade F — Fail.
 */
export function calculateResultSummary(
  subjectTotals: (number | null)[]
): {
  totalCumulative: number | null;
  totalScore: number | null;
  percentageAvg: number | null;
  grade: Grade | null;
  remark: string;
} {
  const validTotals = subjectTotals.filter((s): s is number => s !== null);

  if (validTotals.length === 0) {
    return {
      totalCumulative: null,
      totalScore: null,
      percentageAvg: null,
      grade: null,
      remark: "Scores in progress — final exams pending.",
    };
  }

  const totalCumulative = validTotals.length * 100;
  const totalScore = round2(validTotals.reduce((sum, score) => sum + score, 0));
  const percentageAvg =
    totalCumulative > 0 ? round2((totalScore / totalCumulative) * 100) : null;
  const grade = percentageAvg !== null ? calculateGrade(percentageAvg) : null;
  const remark =
    percentageAvg !== null
      ? calculateRemark(percentageAvg)
      : "Scores in progress — final exams pending.";

  return { totalCumulative, totalScore, percentageAvg, grade, remark };
}
