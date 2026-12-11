"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { useReactToPrint } from "react-to-print";
import { Printer, Download, Loader2, GraduationCap, ShieldAlert, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { SCHOOL_INFO } from "@/lib/school-info";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type Props = {
  studentName: string;
  studentId: string;
  schoolId: string | null;
  password: string;
  pin: string;
  studentClass: string;
  isOpen: boolean;
  onClose: () => void;
};

export default function StudentCard({
  studentName,
  studentId,
  schoolId,
  password,
  pin,
  studentClass,
  isOpen,
  onClose,
}: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const safeFileId = studentId.replace(/[^a-zA-Z0-9_-]/g, "-");

  const handlePrint = useReactToPrint({
    contentRef: cardRef,
    documentTitle: `Student_Card_${safeFileId}`,
    pageStyle: `
      @page { size: A5 landscape; margin: 0; }
      @media print {
        body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; background-color: #FAF7F2; }
      }
    `,
  });

  const handleDownloadJPEG = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    try {
      const { toJpeg } = await import("html-to-image");
      const dataUrl = await toJpeg(cardRef.current, {
        quality: 0.95,
        pixelRatio: 3,
        backgroundColor: "#FAF7F2",
      });
      const link = document.createElement("a");
      link.download = `Student_Card_${safeFileId}.jpeg`;
      link.href = dataUrl;
      link.click();
      toast.success("Student ID card image downloaded");
    } catch (error) {
      console.error("Image download failed:", error);
      toast.error("Failed to download card image");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            Student Result Checker Card
          </DialogTitle>
          <DialogDescription>
            A5 Landscape — Fold in half for a compact A6 dual-sided card.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-start sm:justify-center overflow-x-auto p-3 bg-muted/60 rounded-xl border border-border">
          <div
            ref={cardRef}
            className="report-card-surface w-[594px] h-[420px] relative flex overflow-hidden bg-[#FAF7F2] select-none shrink-0 rounded-lg border border-[#8B5E3C]/20"
            style={{ boxSizing: "border-box" }}
          >
            {/* ── FRONT SIDE ── */}
            <div className="w-1/2 h-full relative p-4 flex flex-col justify-between box-border border-r border-dashed border-[#8B5E3C]/40 bg-gradient-to-b from-white via-[#FAF7F2]/30 to-white">
              <div className="relative z-10 flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#8B5E3C]/20 p-1 shrink-0 shadow-xs">
                  <Image
                    src="/logo.jpg"
                    alt="School Logo"
                    fill
                    sizes="48px"
                    className="object-contain p-0.5 rounded-lg"
                    unoptimized
                  />
                </div>
                <div className="flex-1 text-left">
                  <h3 className="text-[11px] font-black text-[#3D1902] uppercase tracking-wider leading-tight">
                    The Benedictine Academy
                  </h3>
                  <p className="text-[7px] font-bold text-[#8B5E3C] tracking-wide uppercase">
                    Catholic Education Centre
                  </p>
                  <p className="text-[5.5px] text-[#6B5344] mt-0.5 line-clamp-1">
                    {SCHOOL_INFO.address.street}, {SCHOOL_INFO.address.city}
                  </p>
                </div>
              </div>

              <div className="relative z-10 my-auto space-y-1.5">
                <div className="bg-white/90 rounded-lg p-2 border border-[#8B5E3C]/15 shadow-xs flex flex-col">
                  <span className="text-[6px] font-bold text-[#8B5E3C] uppercase tracking-widest mb-0.5">
                    Student Name
                  </span>
                  <span className="text-[11px] font-extrabold text-[#3D1902] truncate">
                    {studentName}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div className="bg-white/90 rounded-lg p-2 border border-[#8B5E3C]/15 shadow-xs flex flex-col">
                    <span className="text-[6px] font-bold text-[#8B5E3C] uppercase tracking-widest mb-0.5">
                      Class
                    </span>
                    <span className="text-[10px] font-bold text-[#3D1902] truncate">
                      {studentClass}
                    </span>
                  </div>
                  <div className="bg-white/90 rounded-lg p-2 border border-[#8B5E3C]/15 shadow-xs flex flex-col">
                    <span className="text-[6px] font-bold text-[#8B5E3C] uppercase tracking-widest mb-0.5">
                      Card ID
                    </span>
                    <span className="text-[9px] font-bold text-[#3D1902] font-mono tracking-tight break-all leading-tight">
                      {studentId}
                    </span>
                  </div>
                </div>

                {schoolId && (
                  <div className="bg-white/90 rounded-lg p-2 border border-[#8B5E3C]/15 shadow-xs flex flex-col">
                    <span className="text-[6px] font-bold text-[#8B5E3C] uppercase tracking-widest mb-0.5">
                      School ID
                    </span>
                    <span className="text-[9.5px] font-bold text-[#3D1902] font-mono tracking-normal break-all leading-tight">
                      {schoolId}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  <div className="bg-gradient-to-r from-[#3D1902] to-[#5C2708] rounded-lg p-2 shadow-sm flex flex-col">
                    <span className="text-[6px] font-bold text-[#FAF7F2]/70 uppercase tracking-widest mb-0.5">
                      Password
                    </span>
                    <span className="text-[9.5px] font-black text-white font-mono tracking-tight break-all leading-tight">
                      {password}
                    </span>
                  </div>
                  <div className="bg-gradient-to-r from-[#8B5E3C] to-[#6B3F2C] rounded-lg p-2 shadow-sm flex flex-col">
                    <span className="text-[6px] font-bold text-[#FAF7F2]/80 uppercase tracking-widest mb-0.5">
                      Result PIN
                    </span>
                    <span className="text-[11px] font-black text-white font-mono tracking-widest break-all leading-tight">
                      {pin}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative z-10 pt-1.5 border-t border-[#8B5E3C]/15 flex items-center justify-between text-[6px] font-medium text-[#8B5E3C]/80">
                <span className="font-bold tracking-tight">
                  thebenedictineacademyportal.com
                </span>
                <span className="text-[5.5px] text-[#6B5344]">
                  Learning in Wisdom
                </span>
              </div>
            </div>

            {/* ── BACK SIDE ── */}
            <div className="w-1/2 h-full relative p-5 flex flex-col justify-between box-border bg-gradient-to-b from-white via-[#FAF7F2]/10 to-white">
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 justify-center bg-[#8B5E3C]/10 py-1.5 rounded-md border border-[#8B5E3C]/20">
                  <ClipboardList className="h-3 w-3 text-[#8B5E3C]" />
                  <h4 className="text-[9px] font-extrabold text-[#3D1902] uppercase tracking-wider">
                    Portal Access Guide
                  </h4>
                </div>

                <div className="space-y-1.5">
                  {[
                    { num: "1", txt: <>Visit <strong>thebenedictineacademyportal.com</strong></> },
                    { num: "2", txt: <>Open the <strong>Student Portal</strong></> },
                    { num: "3", txt: <>Enter your <strong>Card ID</strong>, <strong>School ID</strong>, and <strong>Password</strong>.</> },
                    { num: "4", txt: <>Enter your <strong>Result PIN</strong> to view report cards.</> },
                    { num: "5", txt: <>Print or download your official PDF result.</> },
                  ].map((step) => (
                    <div
                      key={step.num}
                      className="flex gap-2 items-start bg-white p-1.5 rounded border border-[#8B5E3C]/10"
                    >
                      <span className="w-3.5 h-3.5 bg-[#8B5E3C] text-white rounded text-[7px] font-black flex items-center justify-center shrink-0">
                        {step.num}
                      </span>
                      <span className="text-[7.5px] text-[#3D1902] leading-normal flex-1">
                        {step.txt}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 space-y-1">
                <h5 className="text-[7.5px] font-bold text-amber-900 uppercase tracking-wide flex items-center gap-1">
                  <ShieldAlert className="h-3 w-3" /> Keep This Card Safe
                </h5>
                <p className="text-[6.5px] text-amber-900/80 leading-relaxed">
                  Do not share your Password or PIN with anyone. Contact the
                  school office immediately if lost.
                </p>
              </div>

              <div className="pt-2 border-t border-[#8B5E3C]/10 text-center text-[5.5px] text-[#6B5344]">
                <p>{SCHOOL_INFO.address.full}</p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Close
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={downloading}
            onClick={handleDownloadJPEG}
            className="w-full sm:w-auto gap-1.5"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloading ? "Downloading..." : "Download Image"}
          </Button>
          <Button
            type="button"
            onClick={() => handlePrint()}
            className="w-full sm:w-auto gap-1.5"
          >
            <Printer className="h-4 w-4" />
            Print Card (A5)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
