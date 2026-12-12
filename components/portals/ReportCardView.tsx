"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { useReactToPrint } from "react-to-print";
import { Printer, Download, FileDown, Loader2, Award } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  formatTerm,
  formatEvaluation,
  formatStream,
  formatScore,
} from "@/lib/constants";
import { GradeLabel, calculateGrade } from "@/lib/grading";
import { RatingLabel, BEHAVIOUR_KEYS } from "@/lib/rating";
import { SCHOOL_INFO } from "@/lib/school-info";

export interface ReportCardResultRow {
  id?: string;
  subject: { id?: string; name: string };
  firstTest: number | null;
  secondTest: number | null;
  exam: number | null;
  total: number | null;
  grade: string | null;
}

export interface ReportCardData {
  student: {
    name: string;
    studentId: string;
    class: string;
    studentType?: string | null;
    guardianName?: string | null;
  };
  session: {
    year: string;
    term: string;
  };
  results: ReportCardResultRow[];
  socialBehaviour?: Record<string, unknown> | null;
  attendance?: {
    schoolOpened?: number | null;
    schoolPresent?: number | null;
    sportOpened?: number | null;
    sportPresent?: number | null;
    othersOpened?: number | null;
    othersPresent?: number | null;
    organizedActivitiesOpened?: number | null;
    organizedActivitiesPresent?: number | null;
    remark?: string | null;
  } | null;
  summary?: {
    noInClass?: number | null;
    evaluation?: string | null;
    totalCumulative?: number | null;
    totalScore?: number | null;
    percentageAvg?: number | null;
    remark?: string | null;
    classTeacherComment?: string | null;
    headTeacherComment?: string | null;
    nextTermFees?: string | null;
    outstandingFees?: string | null;
    books?: string | null;
    nextTermBegins?: string | null;
    parentName?: string | null;
  } | null;
}

const TRAIT_LABELS: Record<string, string> = {
  obedience: "Obedience",
  honesty: "Honesty",
  responsibility: "Responsibility",
  selfControl: "Self-Control",
  leadership: "Leadership",
  relationshipWithOthers: "Relationship with Others",
  gamesAndSports: "Games & Sports",
  health: "Health",
  neatness: "Neatness",
  manipulativeSkill: "Manipulative Skill",
};

function gradeBadgeClass(grade: string | null): string {
  switch (grade) {
    case "A":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "B":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "C":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "F":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-neutral-100 text-neutral-600 border-neutral-200";
  }
}

export function ReportCardView({
  data,
  extraActions,
  showActions = true,
}: {
  data: ReportCardData;
  extraActions?: React.ReactNode;
  showActions?: boolean;
}) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [downloadingImg, setDownloadingImg] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const safeStudentId = data.student.studentId.replace(/[^a-zA-Z0-9_-]/g, "-");
  const safeYear = data.session.year.replace(/[^a-zA-Z0-9_-]/g, "-");
  const safeTitle = `Report_Card_${safeStudentId}_${safeYear}_${data.session.term}`;

  const handlePrint = useReactToPrint({
    contentRef: reportRef,
    documentTitle: safeTitle,
  });

  /**
   * Captures the report card at a consistent A4 desktop width (794px) even on 375px mobile screens
   * so horizontal scroll tables never clip Exam / Total / Grade columns in PNG or PDF exports.
   */
  const captureA4Png = async (quality: number) => {
    const source = reportRef.current;
    if (!source) throw new Error("Report card ref unavailable");
    const { toPng } = await import("html-to-image");

    const host = document.createElement("div");
    host.style.position = "fixed";
    host.style.left = "-10000px";
    host.style.top = "0";
    host.style.width = "794px";
    host.style.backgroundColor = "#ffffff";
    host.style.zIndex = "-1";
    host.setAttribute("aria-hidden", "true");

    const clone = source.cloneNode(true) as HTMLElement;
    clone.style.width = "794px";
    clone.style.maxWidth = "794px";
    clone.style.overflow = "visible";
    clone.style.boxShadow = "none";
    clone.style.borderRadius = "0";

    // Ensure nested scroll containers expand fully inside the A4 capture
    clone.querySelectorAll<HTMLElement>("*").forEach((el) => {
      const cls = typeof el.className === "string" ? el.className : "";
      if (cls.includes("overflow-x-auto") || cls.includes("overflow-hidden")) {
        el.style.overflow = "visible";
      }
    });

    host.appendChild(clone);
    document.body.appendChild(host);

    try {
      const width = 794;
      const height = Math.max(clone.scrollHeight, clone.offsetHeight, 600);
      const dataUrl = await toPng(clone, {
        quality,
        pixelRatio: 2,
        width,
        height,
        backgroundColor: "#ffffff",
      });
      return { dataUrl, width, height };
    } finally {
      document.body.removeChild(host);
    }
  };

  const handleDownloadImage = async () => {
    if (!reportRef.current) return;
    setDownloadingImg(true);
    try {
      const { dataUrl } = await captureA4Png(0.98);
      const link = document.createElement("a");
      link.download = `${safeTitle}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Report card image downloaded");
    } catch (error) {
      console.error("Failed to download image:", error);
      toast.error("Could not generate image. Try Print / Save as PDF.");
    } finally {
      setDownloadingImg(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    setDownloadingPdf(true);
    try {
      const [{ dataUrl: imgData, width, height }, { jsPDF }] =
        await Promise.all([captureA4Png(0.95), import("jspdf")]);
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const contentWidth = pageWidth - margin * 2;
      const printablePageHeightMm = pageHeight - margin * 2;

      // Slice source image cleanly per A4 page height so margins never bleed or duplicate
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = imgData;
      });

      const imgPxWidth = img.naturalWidth || width * 2;
      const imgPxHeight = img.naturalHeight || height * 2;
      const pageSlicePxHeight = Math.floor(
        (printablePageHeightMm / contentWidth) * imgPxWidth
      );

      let offsetY = 0;
      let pageIndex = 0;

      while (offsetY < imgPxHeight) {
        const sliceHeight = Math.min(pageSlicePxHeight, imgPxHeight - offsetY);
        const canvas = document.createElement("canvas");
        canvas.width = imgPxWidth;
        canvas.height = sliceHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(
            img,
            0,
            offsetY,
            imgPxWidth,
            sliceHeight,
            0,
            0,
            imgPxWidth,
            sliceHeight
          );
        }
        const sliceDataUrl = canvas.toDataURL("image/png", 0.95);
        const sliceHeightMm = (sliceHeight * contentWidth) / imgPxWidth;

        if (pageIndex > 0) pdf.addPage();
        pdf.addImage(
          sliceDataUrl,
          "PNG",
          margin,
          margin,
          contentWidth,
          sliceHeightMm
        );

        offsetY += sliceHeight;
        pageIndex++;
      }

      pdf.save(`${safeTitle}.pdf`);
      toast.success("Report card PDF downloaded");
    } catch (error) {
      console.error("Failed to download PDF:", error);
      toast.error("Could not generate PDF. Try the Print button instead.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const validResults = data.results.filter(
    (r) =>
      r.firstTest !== null ||
      r.secondTest !== null ||
      r.exam !== null ||
      r.total !== null
  );

  const avg =
    (data.summary?.totalCumulative ?? 0) > 0
      ? data.summary?.percentageAvg
      : null;
  const overallGrade =
    avg !== null && avg !== undefined ? calculateGrade(avg) : null;

  const behaviour = data.socialBehaviour;
  const attendance = data.attendance;
  const summary = data.summary;

  return (
    <div className="space-y-4">
      {showActions && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => handlePrint()}
              className="gap-1.5"
            >
              <Printer className="h-4 w-4" />
              Print Report Card
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="gap-1.5"
            >
              {downloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4" />
              )}
              Download PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadImage}
              disabled={downloadingImg}
              className="gap-1.5"
            >
              {downloadingImg ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Save Image
            </Button>
          </div>
          {extraActions}
        </div>
      )}

      {/* Official Report Card Surface (Always Crisp Light Paper Theme) */}
      <div
        ref={reportRef}
        className="print-area report-card-surface rounded-2xl border border-[#8B5E3C]/20 shadow-sm p-4 sm:p-7 md:p-9 space-y-6"
      >
        {/* ── School Header ── */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 border-b-2 border-[#8B5E3C]/30 pb-5 text-center sm:text-left">
          <div className="relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl overflow-hidden border border-[#8B5E3C]/25 bg-white p-1">
            <Image
              src="/logo.jpg"
              alt="The Benedictine Academy Crest"
              fill
              unoptimized
              className="object-contain"
              sizes="80px"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-wide text-[#3D1902]">
              The Benedictine Academy
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#8B5E3C] uppercase tracking-wider">
              Catholic Education Centre &middot; Learning in Wisdom
            </p>
            <p className="text-xs text-[#6B5344] mt-0.5">
              {SCHOOL_INFO.address.street}, {SCHOOL_INFO.address.city},{" "}
              {SCHOOL_INFO.address.state}
            </p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2] border border-[#8B5E3C]/25 px-3 py-1 text-xs font-bold text-[#3D1902]">
              <Award className="h-3.5 w-3.5 text-[#8B5E3C]" />
              Terminal Academic Report Sheet &mdash; {data.session.year} (
              {formatTerm(data.session.term)})
            </div>
          </div>
        </div>

        {/* ── Student Metadata Grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-[#FAF7F2] border border-[#8B5E3C]/15 p-3.5 sm:p-4 text-xs sm:text-sm">
          <div>
            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#8B5E3C]">
              Student Name
            </p>
            <p className="font-bold text-[#3D1902] mt-0.5 break-words">
              {data.student.name}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#8B5E3C]">
              Card ID
            </p>
            <p className="font-mono font-bold text-[#3D1902] mt-0.5">
              {data.student.studentId}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#8B5E3C]">
              Class
            </p>
            <p className="font-bold text-[#3D1902] mt-0.5">
              {data.student.class}
              {data.student.studentType
                ? ` · ${formatStream(data.student.studentType)}`
                : ""}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#8B5E3C]">
              No. in Class
            </p>
            <p className="font-bold text-[#3D1902] mt-0.5">
              {summary?.noInClass ?? "—"}
            </p>
          </div>
        </div>

        {/* ── Academic Performance Table ── */}
        <div className="space-y-2">
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#3D1902]">
            Academic Performance
          </h2>
          <div
            tabIndex={0}
            role="region"
            aria-label="Subject scores table"
            className="overflow-x-auto rounded-xl border border-[#8B5E3C]/20"
          >
            <table className="w-full text-xs sm:text-sm border-collapse min-w-[460px]">
              <thead>
                <tr className="bg-[#FAF7F2] text-[#3D1902] border-b border-[#8B5E3C]/20">
                  <th className="text-left py-2.5 px-3 font-bold">Subject</th>
                  <th className="text-center py-2.5 px-2 font-bold">1st Test (20)</th>
                  <th className="text-center py-2.5 px-2 font-bold">2nd Test (20)</th>
                  <th className="text-center py-2.5 px-2 font-bold">Exam (60)</th>
                  <th className="text-center py-2.5 px-2 font-bold">Total (100)</th>
                  <th className="text-center py-2.5 px-3 font-bold">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8B5E3C]/10">
                {validResults.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 text-center text-[#6B5344]"
                    >
                      No subject scores recorded for this term yet.
                    </td>
                  </tr>
                ) : (
                  validResults.map((row, idx) => (
                    <tr
                      key={row.id || `${row.subject.name}-${idx}`}
                      className={idx % 2 === 1 ? "bg-[#FAF7F2]/40" : "bg-white"}
                    >
                      <td className="py-2 px-3 font-medium text-[#3D1902]">
                        {row.subject.name}
                      </td>
                      <td className="py-2 px-2 text-center tabular-nums text-[#3D1902]">
                        {formatScore(row.firstTest)}
                      </td>
                      <td className="py-2 px-2 text-center tabular-nums text-[#3D1902]">
                        {formatScore(row.secondTest)}
                      </td>
                      <td className="py-2 px-2 text-center tabular-nums text-[#3D1902]">
                        {formatScore(row.exam)}
                      </td>
                      <td className="py-2 px-2 text-center font-bold tabular-nums text-[#3D1902]">
                        {formatScore(row.total)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span
                          className={`inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-bold ${gradeBadgeClass(row.grade)}`}
                        >
                          {row.grade ?? "—"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Performance Summary Strip ── */}
        {summary && (
          <div className="print-avoid-break grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-[#FAF7F2] border border-[#8B5E3C]/20 p-3.5 sm:p-4">
            <div>
              <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                Total Score
              </p>
              <p className="text-base sm:text-lg font-black text-[#3D1902] tabular-nums">
                {formatScore(summary.totalScore)}
                {summary.totalCumulative
                  ? ` / ${formatScore(summary.totalCumulative)}`
                  : ""}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                Percentage Average
              </p>
              <p className="text-base sm:text-lg font-black text-[#3D1902] tabular-nums">
                {formatScore(summary.percentageAvg, "%")}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                Overall Grade
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${gradeBadgeClass(overallGrade)}`}
                >
                  {overallGrade ?? "—"}
                </span>
                {overallGrade && (
                  <span className="text-xs font-semibold text-[#3D1902]">
                    {GradeLabel[overallGrade]}
                  </span>
                )}
              </div>
            </div>
            <div>
              <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                Evaluation
              </p>
              <p className="text-sm font-bold text-[#3D1902] mt-0.5">
                {formatEvaluation(summary.evaluation)}
              </p>
            </div>
            {summary.remark && (
              <div className="col-span-2 sm:col-span-4 border-t border-[#8B5E3C]/15 pt-2.5">
                <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                  Performance Remark
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#3D1902] mt-0.5">
                  {summary.remark}
                </p>
              </div>
            )}
          </div>
        )}

        {/* ── Social Behaviour & Attendance Side-by-Side ── */}
        <div className="print-avoid-break grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Social Behaviour */}
          <div className="rounded-xl border border-[#8B5E3C]/20 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D1902]">
                Social Behaviour &amp; Conduct
              </h3>
              {behaviour && typeof behaviour.percentageAvg === "number" && (
                <Badge
                  variant="outline"
                  className="text-[11px] bg-[#FAF7F2] text-[#3D1902] border-[#8B5E3C]/30"
                >
                  {formatScore(behaviour.percentageAvg, "%")}
                </Badge>
              )}
            </div>
            {behaviour ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  {BEHAVIOUR_KEYS.map((key) => {
                    const rawVal = behaviour[key] as
                      | keyof typeof RatingLabel
                      | null
                      | undefined;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-2 border-b border-[#8B5E3C]/10 pb-1"
                      >
                        <span className="text-[#6B5344] truncate">
                          {TRAIT_LABELS[key] || key}
                        </span>
                        <span className="font-semibold text-[#3D1902] shrink-0">
                          {rawVal && RatingLabel[rawVal]
                            ? RatingLabel[rawVal]
                            : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#6B5344]">
                  <span>
                    Score:{" "}
                    <strong className="text-[#3D1902]">
                      {formatScore(behaviour.totalScored as number | null)} /{" "}
                      {formatScore(behaviour.totalCumulative as number | null)}
                    </strong>
                  </span>
                  {typeof behaviour.remark === "string" && behaviour.remark && (
                    <span className="font-semibold text-[#3D1902]">
                      {behaviour.remark}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#6B5344]">
                No social behaviour ratings recorded.
              </p>
            )}
          </div>

          {/* Attendance */}
          <div className="rounded-xl border border-[#8B5E3C]/20 p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D1902]">
              Attendance Record
            </h3>
            {attendance ? (
              <div className="space-y-2 text-xs">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-[#8B5E3C]/15 text-[#8B5E3C]">
                      <th className="text-left py-1 font-semibold">Category</th>
                      <th className="text-center py-1 font-semibold">Opened</th>
                      <th className="text-center py-1 font-semibold">Present</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8B5E3C]/10">
                    <tr>
                      <td className="py-1.5 text-[#3D1902]">School Days</td>
                      <td className="py-1.5 text-center font-medium">
                        {attendance.schoolOpened ?? "—"}
                      </td>
                      <td className="py-1.5 text-center font-bold text-[#3D1902]">
                        {attendance.schoolPresent ?? "—"}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-[#3D1902]">Sports &amp; Games</td>
                      <td className="py-1.5 text-center font-medium">
                        {attendance.sportOpened ?? "—"}
                      </td>
                      <td className="py-1.5 text-center font-bold text-[#3D1902]">
                        {attendance.sportPresent ?? "—"}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-[#3D1902]">Organized Activities</td>
                      <td className="py-1.5 text-center font-medium">
                        {attendance.organizedActivitiesOpened ?? "—"}
                      </td>
                      <td className="py-1.5 text-center font-bold text-[#3D1902]">
                        {attendance.organizedActivitiesPresent ?? "—"}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-[#3D1902]">Other Events</td>
                      <td className="py-1.5 text-center font-medium">
                        {attendance.othersOpened ?? "—"}
                      </td>
                      <td className="py-1.5 text-center font-bold text-[#3D1902]">
                        {attendance.othersPresent ?? "—"}
                      </td>
                    </tr>
                  </tbody>
                </table>
                {attendance.remark && (
                  <p className="pt-1 border-t border-[#8B5E3C]/10 text-[#6B5344]">
                    <span className="font-semibold text-[#3D1902]">Remark:</span>{" "}
                    {attendance.remark}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#6B5344]">
                No attendance details recorded.
              </p>
            )}
          </div>
        </div>

        {/* ── Comments, Fees & Resumption Info ── */}
        {summary && (
          <div className="print-avoid-break space-y-3 rounded-xl border border-[#8B5E3C]/20 p-3.5 sm:p-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] uppercase font-bold text-[#8B5E3C]">
                  Class Teacher&apos;s Comment
                </p>
                <p className="mt-0.5 text-[#3D1902]">
                  {summary.classTeacherComment || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-[#8B5E3C]">
                  Head Teacher&apos;s Comment
                </p>
                <p className="mt-0.5 text-[#3D1902]">
                  {summary.headTeacherComment || "—"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#8B5E3C]/15 pt-3">
              <div>
                <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                  Next Term Begins
                </p>
                <p className="font-semibold text-[#3D1902]">
                  {summary.nextTermBegins || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                  Next Term Fees
                </p>
                <p className="font-semibold text-[#3D1902]">
                  {summary.nextTermFees || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                  Outstanding Fees
                </p>
                <p className="font-semibold text-[#3D1902]">
                  {summary.outstandingFees || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-[#8B5E3C]">
                  Books / Materials
                </p>
                <p className="font-semibold text-[#3D1902]">
                  {summary.books || "—"}
                </p>
              </div>
            </div>

            {(summary.parentName || data.student.guardianName) && (
              <div className="border-t border-[#8B5E3C]/15 pt-2.5 text-xs text-[#6B5344]">
                Parent / Guardian:{" "}
                <strong className="text-[#3D1902]">
                  {summary.parentName || data.student.guardianName}
                </strong>
              </div>
            )}
          </div>
        )}

        {/* ── Proprietor's Signature ── */}
        <div className="print-avoid-break flex justify-end">
          <div className="flex w-56 flex-col items-center text-center sm:w-64">
            <Image
              src="/proprietor-signature.png"
              alt="Signature of the Proprietor"
              width={900}
              height={541}
              unoptimized
              className="h-auto w-40 sm:w-48"
            />
            <div className="mt-1 w-full border-t border-[#3D1902]/60 pt-1.5">
              <p className="text-xs sm:text-sm font-bold text-[#3D1902]">
                Rev. Fr. Alphonsus Eromosele Ahiaegbe
              </p>
              <p className="text-[10px] uppercase font-semibold tracking-wider text-[#8B5E3C]">
                Proprietor
              </p>
            </div>
          </div>
        </div>

        {/* ── Official Grading Legend ── */}
        <div className="print-avoid-break flex flex-wrap items-center justify-between gap-2 border-t border-[#8B5E3C]/20 pt-3 text-[11px] text-[#6B5344]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-bold text-[#3D1902]">Grading Key:</span>
            <span>
              <strong>A</strong> = Distinction (90%+)
            </span>
            <span>
              <strong>B</strong> = Credit (70–89%)
            </span>
            <span>
              <strong>C</strong> = Pass (50–69%)
            </span>
            <span>
              <strong>F</strong> = Fail (&lt;50%)
            </span>
          </div>
          <span className="font-medium text-[#8B5E3C]">
            Official Digital Transcript
          </span>
        </div>
      </div>
    </div>
  );
}
