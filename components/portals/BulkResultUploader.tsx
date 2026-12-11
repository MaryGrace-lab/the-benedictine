"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Grid3X3,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { BulkMatrixSkeleton } from "@/components/portals/skeletons";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  formatTerm,
  formatStream,
  formatEvaluation,
  EVALUATIONS,
} from "@/lib/constants";
import { calculateSubjectResult } from "@/lib/grading";
import { SSS1_STREAM } from "@/lib/subjects";
import {
  parseSpreadsheetFile,
  downloadCsvFile,
  downloadXlsxFile,
  getCellByAliases,
} from "@/lib/spreadsheets";

export interface BulkStudentOption {
  studentId: string;
  firstName: string;
  lastName: string;
  class: string;
  studentType: string | null;
}

export interface BulkSessionOption {
  id: string;
  year: string;
  term: string;
  isActive: boolean;
}

interface SubjectOption {
  id: string;
  name: string;
  level: string;
  stream: string | null;
}

interface CellScore {
  firstTest: string;
  secondTest: string;
  exam: string;
}

interface Props {
  role: "ADMIN" | "TEACHER";
  students: BulkStudentOption[];
  sessions: BulkSessionOption[];
  availableClasses: string[];
  homeroomClass?: string | null;
}

function parseStrictOptionalNumber(val: string): {
  value: number | null;
  invalid: boolean;
} {
  const trimmed = val.trim();
  if (trimmed === "") return { value: null, invalid: false };
  const num = Number(trimmed);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return { value: null, invalid: true };
  }
  return { value: num, invalid: false };
}

export function BulkResultUploader({
  role,
  students,
  sessions,
  availableClasses,
  homeroomClass = null,
}: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultSession =
    sessions.find((s) => s.isActive)?.id || sessions[0]?.id || "";
  const defaultClass = availableClasses[0] || "";

  const [selectedSessionId, setSelectedSessionId] = useState(defaultSession);
  const [selectedClass, setSelectedClass] = useState(defaultClass);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [loadingContext, setLoadingContext] = useState(false);

  // Matrix scores keyed by `${studentId}::${subjectId}`
  const [matrix, setMatrix] = useState<Record<string, CellScore>>({});
  // Track cells that had a saved DB record when loaded so blanking them deletes cleanly
  const [loadedCellKeys, setLoadedCellKeys] = useState<Set<string>>(new Set());

  // Optional shared batch metadata (Homeroom / Admin)
  const [batchNoInClass, setBatchNoInClass] = useState("");
  const [batchEvaluation, setBatchEvaluation] = useState("NONE");
  const [batchClassComment, setBatchClassComment] = useState("");
  const [batchSchoolOpened, setBatchSchoolOpened] = useState("");
  const [batchNextTermBegins, setBatchNextTermBegins] = useState("");
  const [batchNextTermFees, setBatchNextTermFees] = useState("");
  const [batchHeadComment, setBatchHeadComment] = useState("");

  // CSV / Excel file import preview state
  const [sheetFileName, setSheetFileName] = useState("");
  const [importedPreview, setImportedPreview] = useState<
    {
      rowNum: number;
      studentId: string;
      studentName: string;
      firstTest: number | null;
      secondTest: number | null;
      exam: number | null;
      error?: string;
    }[]
  >([]);

  const [submitting, setSubmitting] = useState(false);
  const [resultBanner, setResultBanner] = useState<{
    message: string;
    processed: number;
    failed: number;
    errors?: string[];
  } | null>(null);

  const canEditHomeroom =
    role === "ADMIN" || (homeroomClass !== null && homeroomClass === selectedClass);
  const canEditAdminFields = role === "ADMIN";

  // Students enrolled in selectedClass
  const classStudents = React.useMemo(
    () => students.filter((s) => s.class === selectedClass),
    [students, selectedClass]
  );

  // Selected subject object
  const activeSubject = React.useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) || null,
    [subjects, selectedSubjectId]
  );

  // Filter class students to only those eligible for the selected subject's stream (solves mixed SSS streams!)
  const eligibleStudents = React.useMemo(() => {
    if (!activeSubject) return classStudents;
    if (
      activeSubject.level === "SSS" &&
      activeSubject.stream &&
      activeSubject.stream !== "ALL" &&
      activeSubject.stream !== SSS1_STREAM
    ) {
      return classStudents.filter(
        (s) => !s.studentType || s.studentType === activeSubject.stream
      );
    }
    return classStudents;
  }, [classStudents, activeSubject]);

  // Load authorized subjects + pre-load existing scores when (class, session) changes
  useEffect(() => {
    if (!selectedClass || !selectedSessionId) return;
    let cancelled = false;

    const loadClassData = async () => {
      setLoadingContext(true);
      setResultBanner(null);
      setImportedPreview([]);
      setSheetFileName("");

      try {
        const subjectParams = new URLSearchParams({
          class: selectedClass,
          portalRole: role,
        });
        const preloadParams = new URLSearchParams({
          class: selectedClass,
          sessionId: selectedSessionId,
          portalRole: role,
        });

        const [subjRes, preloadRes] = await Promise.all([
          fetch(`/api/subjects?${subjectParams.toString()}`, {
            cache: "no-store",
          }),
          fetch(`/api/results/bulk-upload?${preloadParams.toString()}`, {
            cache: "no-store",
          }),
        ]);

        if (cancelled) return;

        const subjData = subjRes.ok ? await subjRes.json() : { subjects: [] };
        const preloadData = preloadRes.ok
          ? await preloadRes.json()
          : { scoresByStudent: {} };

        const loadedSubjects: SubjectOption[] = subjData.subjects || [];
        setSubjects(loadedSubjects);
        setSelectedSubjectId((prev) =>
          loadedSubjects.some((s) => s.id === prev)
            ? prev
            : loadedSubjects[0]?.id || ""
        );

        const nextMatrix: Record<string, CellScore> = {};
        const nextLoadedKeys = new Set<string>();
        const scoresByStudent = preloadData.scoresByStudent || {};
        for (const [cardId, subjScores] of Object.entries(scoresByStudent)) {
          for (const [subjId, sc] of Object.entries(
            subjScores as Record<
              string,
              { firstTest: number | null; secondTest: number | null; exam: number | null }
            >
          )) {
            const cellKey = `${cardId}::${subjId}`;
            nextMatrix[cellKey] = {
              firstTest: sc.firstTest != null ? String(sc.firstTest) : "",
              secondTest: sc.secondTest != null ? String(sc.secondTest) : "",
              exam: sc.exam != null ? String(sc.exam) : "",
            };
            if (sc.firstTest != null || sc.secondTest != null || sc.exam != null) {
              nextLoadedKeys.add(cellKey);
            }
          }
        }
        setMatrix(nextMatrix);
        setLoadedCellKeys(nextLoadedKeys);
        // Reset shared class metadata so values never bleed across classes/sessions
        setBatchNoInClass("");
        setBatchEvaluation("NONE");
        setBatchClassComment("");
        setBatchSchoolOpened("");
        setBatchNextTermBegins("");
        setBatchNextTermFees("");
        setBatchHeadComment("");
      } catch {
        if (!cancelled) toast.error("Failed to load class subjects and scores");
      } finally {
        if (!cancelled) setLoadingContext(false);
      }
    };

    loadClassData();
    return () => {
      cancelled = true;
    };
  }, [selectedClass, selectedSessionId, role]);

  // Clear stale CSV preview whenever the target subject changes
  useEffect(() => {
    setImportedPreview([]);
    setSheetFileName("");
  }, [selectedSubjectId]);

  const updateMatrixCell = (
    studentId: string,
    subjectId: string,
    field: keyof CellScore,
    value: string
  ) => {
    const key = `${studentId}::${subjectId}`;
    setMatrix((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || { firstTest: "", secondTest: "", exam: "" }),
        [field]: value,
      },
    }));
  };

  const buildSharedMetadata = () => {
    const meta: Record<string, unknown> = {};
    if (canEditHomeroom) {
      if (batchNoInClass.trim()) {
        meta.noInClass = Number(batchNoInClass);
      }
      if (batchEvaluation !== "NONE") {
        meta.evaluation = batchEvaluation;
      }
      if (batchClassComment.trim()) {
        meta.classTeacherComment = batchClassComment.trim();
      }
      if (batchSchoolOpened.trim()) {
        // Send ONLY schoolOpened so each student's existing schoolPresent & other attendance fields are preserved
        meta.attendance = {
          schoolOpened: Number(batchSchoolOpened),
        };
      }
    }
    if (canEditAdminFields) {
      if (batchNextTermBegins.trim()) {
        meta.nextTermBegins = batchNextTermBegins.trim();
      }
      if (batchNextTermFees.trim()) {
        meta.nextTermFees = batchNextTermFees.trim();
      }
      if (batchHeadComment.trim()) {
        meta.headTeacherComment = batchHeadComment.trim();
      }
    }
    return meta;
  };

  const handleSubmitMatrix = async () => {
    if (!selectedSessionId || !selectedClass || !selectedSubjectId) {
      toast.error("Select session, class, and subject first.");
      return;
    }

    const payloadResults: {
      studentId: string;
      scores: {
        subjectId: string;
        firstTest: number | null;
        secondTest: number | null;
        exam: number | null;
        clear?: boolean;
      }[];
    }[] = [];

    for (const stu of eligibleStudents) {
      const cellKey = `${stu.studentId}::${selectedSubjectId}`;
      const cell = matrix[cellKey];
      const wasLoaded = loadedCellKeys.has(cellKey);
      if (!cell && !wasLoaded) continue;

      const t1Parsed = parseStrictOptionalNumber(cell?.firstTest ?? "");
      const t2Parsed = parseStrictOptionalNumber(cell?.secondTest ?? "");
      const exParsed = parseStrictOptionalNumber(cell?.exam ?? "");

      if (t1Parsed.invalid || t2Parsed.invalid || exParsed.invalid) {
        toast.error(
          `Invalid numeric score for ${stu.firstName} ${stu.lastName}.`
        );
        return;
      }

      const t1 = t1Parsed.value;
      const t2 = t2Parsed.value;
      const ex = exParsed.value;

      if (t1 === null && t2 === null && ex === null) {
        if (!wasLoaded) continue;
        payloadResults.push({
          studentId: stu.studentId,
          scores: [
            {
              subjectId: selectedSubjectId,
              firstTest: null,
              secondTest: null,
              exam: null,
              clear: true,
            },
          ],
        });
        continue;
      }

      if (
        (t1 !== null && (t1 < 0 || t1 > 20)) ||
        (t2 !== null && (t2 < 0 || t2 > 20)) ||
        (ex !== null && (ex < 0 || ex > 60))
      ) {
        toast.error(
          `Out-of-range score for ${stu.firstName} ${stu.lastName} (Tests 0–20, Exam 0–60).`
        );
        return;
      }

      payloadResults.push({
        studentId: stu.studentId,
        scores: [
          {
            subjectId: selectedSubjectId,
            firstTest: t1,
            secondTest: t2,
            exam: ex,
          },
        ],
      });
    }

    if (payloadResults.length === 0) {
      toast.error("Enter at least one student score before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/results/bulk-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          class: selectedClass,
          portalRole: role,
          results: payloadResults,
          ...buildSharedMetadata(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Bulk upload failed");
        return;
      }

      toast.success(data.message);
      setResultBanner({
        message: data.message,
        processed: data.processed,
        failed: data.failed,
        errors: data.errors,
      });
      router.refresh();
    } catch {
      toast.error("Network error during bulk upload");
    } finally {
      setSubmitting(false);
    }
  };

  // Download class+subject spreadsheet template pre-filled with students and any existing scores
  const handleDownloadTemplate = async (format: "csv" | "xlsx") => {
    if (!activeSubject) {
      toast.error("Select a subject first");
      return;
    }

    const headers = [
      "Card ID",
      "Student Name",
      "Department",
      "1st Test (20)",
      "2nd Test (20)",
      "Exam (60)",
    ];

    const rows = eligibleStudents.map((stu) => {
      const cell = matrix[`${stu.studentId}::${activeSubject.id}`];
      return [
        stu.studentId,
        `${stu.firstName} ${stu.lastName}`,
        stu.studentType || "",
        cell?.firstTest ? Number(cell.firstTest) : "",
        cell?.secondTest ? Number(cell.secondTest) : "",
        cell?.exam ? Number(cell.exam) : "",
      ];
    });

    const safeName = `${selectedClass.replace(/\s+/g, "_")}_${activeSubject.name.replace(/[^a-zA-Z0-9]+/g, "_")}_Scores`;
    if (format === "csv") {
      downloadCsvFile(`${safeName}.csv`, headers, rows);
    } else {
      await downloadXlsxFile(`${safeName}.xlsx`, headers, rows);
    }
  };

  const handleSheetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { rows } = await parseSpreadsheetFile(file);
      if (rows.length === 0) {
        toast.error("The uploaded spreadsheet has no rows.");
        return;
      }

      const eligibleMap = new Map(
        eligibleStudents.map((s) => [s.studentId.toLowerCase(), s])
      );

      const preview = rows.map((raw, idx) => {
        const cardId = getCellByAliases(raw, ["Card ID", "studentId", "Student ID"]);
        const rawT1 = getCellByAliases(raw, ["1st Test (20)", "1st Test", "1st CA (20)", "1st CA", "firstTest", "Test 1"]);
        const rawT2 = getCellByAliases(raw, ["2nd Test (20)", "2nd Test", "2nd CA (20)", "2nd CA", "secondTest", "Test 2"]);
        const rawEx = getCellByAliases(raw, ["Exam (60)", "Exam", "exam"]);

        const t1Parsed = parseStrictOptionalNumber(rawT1);
        const t2Parsed = parseStrictOptionalNumber(rawT2);
        const exParsed = parseStrictOptionalNumber(rawEx);
        const t1 = t1Parsed.value;
        const t2 = t2Parsed.value;
        const ex = exParsed.value;

        const stu = eligibleMap.get(cardId.toLowerCase());
        let error: string | undefined;

        if (!cardId) error = "Missing Card ID";
        else if (!stu)
          error = `Student not in ${selectedClass}${activeSubject?.stream && activeSubject.stream !== "ALL" && activeSubject.stream !== SSS1_STREAM ? ` (${activeSubject.stream})` : ""}`;
        else if (t1Parsed.invalid) error = `Invalid 1st Test value ("${rawT1}")`;
        else if (t2Parsed.invalid) error = `Invalid 2nd Test value ("${rawT2}")`;
        else if (exParsed.invalid) error = `Invalid Exam value ("${rawEx}")`;
        else if (t1 !== null && (t1 < 0 || t1 > 20)) error = "1st Test must be 0–20";
        else if (t2 !== null && (t2 < 0 || t2 > 20)) error = "2nd Test must be 0–20";
        else if (ex !== null && (ex < 0 || ex > 60)) error = "Exam must be 0–60";
        else if (t1 === null && t2 === null && ex === null)
          error = "All scores blank (will skip)";

        return {
          rowNum: idx + 1,
          studentId: stu?.studentId || cardId,
          studentName: stu ? `${stu.firstName} ${stu.lastName}` : "Unknown",
          firstTest: t1,
          secondTest: t2,
          exam: ex,
          error,
        };
      });

      setSheetFileName(file.name);
      setImportedPreview(preview);
      const validRows = preview.filter((r) => !r.error).length;
      toast.success(`Parsed ${preview.length} rows (${validRows} ready to save).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not read file");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const validSheetRows = importedPreview.filter((r) => !r.error);

  const handleSubmitSheet = async () => {
    if (!selectedSessionId || !selectedClass || !selectedSubjectId) return;
    if (validSheetRows.length === 0) {
      toast.error("No valid rows to upload.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/results/bulk-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: selectedSessionId,
          class: selectedClass,
          portalRole: role,
          results: validSheetRows.map((r) => ({
            studentId: r.studentId,
            scores: [
              {
                subjectId: selectedSubjectId,
                firstTest: r.firstTest,
                secondTest: r.secondTest,
                exam: r.exam,
              },
            ],
          })),
          ...buildSharedMetadata(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Spreadsheet import failed");
        return;
      }

      toast.success(data.message);
      setResultBanner({
        message: data.message,
        processed: data.processed,
        failed: data.failed,
        errors: data.errors,
      });

      // Mirror saved scores into matrix so UI stays 100% synced
      setMatrix((prev) => {
        const next = { ...prev };
        for (const r of validSheetRows) {
          next[`${r.studentId}::${selectedSubjectId}`] = {
            firstTest: r.firstTest != null ? String(r.firstTest) : "",
            secondTest: r.secondTest != null ? String(r.secondTest) : "",
            exam: r.exam != null ? String(r.exam) : "",
          };
        }
        return next;
      });
      setImportedPreview([]);
      setSheetFileName("");
      router.refresh();
    } catch {
      toast.error("Network error during spreadsheet import");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Bulk Result Upload
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Enter scores for an entire class in the live grid or upload a
          completed CSV/Excel score sheet. Existing scores are pre-loaded so
          other subjects are never overwritten.
        </p>
      </div>

      {/* ── Scope Picker ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            1. Choose Session, Class &amp; Subject
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>Academic Session</Label>
            <Select
              value={selectedSessionId}
              onValueChange={setSelectedSessionId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose session" />
              </SelectTrigger>
              <SelectContent>
                {sessions.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.year} · {formatTerm(s.term)}
                    {s.isActive ? " (Active)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Class</Label>
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger>
                <SelectValue placeholder="Choose class" />
              </SelectTrigger>
              <SelectContent>
                {availableClasses.map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Subject</Label>
            <Select
              value={selectedSubjectId}
              onValueChange={setSelectedSubjectId}
              disabled={subjects.length === 0}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    subjects.length === 0
                      ? "No assigned subjects"
                      : "Choose subject"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((subj) => (
                  <SelectItem key={subj.id} value={subj.id}>
                    {subj.name}
                    {subj.stream &&
                    subj.stream !== "ALL" &&
                    subj.stream !== SSS1_STREAM
                      ? ` (${formatStream(subj.stream)})`
                      : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* ── Result Banner ── */}
      {resultBanner && (
        <div className="rounded-2xl border border-success/30 bg-success/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm">
            <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-foreground">
                {resultBanner.message}
              </p>
              {resultBanner.errors && resultBanner.errors.length > 0 && (
                <div className="text-xs text-destructive mt-1 space-y-0.5">
                  {resultBanner.errors.map((err, i) => (
                    <p key={i}>{err}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setResultBanner(null)}
            className="gap-1.5 shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Dismiss
          </Button>
        </div>
      )}

      {/* ── Optional Shared Term Details (Role-Scoped) ── */}
      {(canEditHomeroom || canEditAdminFields) && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Optional Shared Class Info (Applied to Saved Students Only)
            </CardTitle>
            <CardDescription>
              Leave any field blank to preserve each student&apos;s existing
              value.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {canEditHomeroom && (
              <>
                <div className="space-y-1">
                  <Label className="text-xs">No. in Class</Label>
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    value={batchNoInClass}
                    onChange={(e) => setBatchNoInClass(e.target.value)}
                    placeholder={`Leave blank (current: ${classStudents.length})`}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">School Days Opened</Label>
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    value={batchSchoolOpened}
                    onChange={(e) => setBatchSchoolOpened(e.target.value)}
                    placeholder="Leave blank to keep existing"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Default Evaluation</Label>
                  <Select
                    value={batchEvaluation}
                    onValueChange={setBatchEvaluation}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Leave unchanged</SelectItem>
                      {EVALUATIONS.map((ev) => (
                        <SelectItem key={ev} value={ev}>
                          {formatEvaluation(ev)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Class Teacher Comment</Label>
                  <Input
                    value={batchClassComment}
                    onChange={(e) => setBatchClassComment(e.target.value)}
                    placeholder="Leave blank to keep existing"
                  />
                </div>
              </>
            )}

            {canEditAdminFields && (
              <>
                <div className="space-y-1">
                  <Label className="text-xs">Next Term Begins (Admin)</Label>
                  <Input
                    value={batchNextTermBegins}
                    onChange={(e) => setBatchNextTermBegins(e.target.value)}
                    placeholder="e.g. Jan 12, 2026"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Next Term Fees (Admin)</Label>
                  <Input
                    value={batchNextTermFees}
                    onChange={(e) => setBatchNextTermFees(e.target.value)}
                    placeholder="e.g. ₦85,000"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Head Teacher Comment (Admin)</Label>
                  <Input
                    value={batchHeadComment}
                    onChange={(e) => setBatchHeadComment(e.target.value)}
                    placeholder="Leave blank to keep existing"
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Two Upload Modes: In-Browser Matrix OR CSV/Excel ── */}
      {loadingContext ? (
        <BulkMatrixSkeleton />
      ) : (
        <Tabs defaultValue="matrix">
          <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto">
            <TabsTrigger value="matrix" className="gap-1.5">
              <Grid3X3 className="h-4 w-4 shrink-0" />
              <span className="truncate">
                <span className="sr-only sm:not-sr-only">Interactive </span>
                Grid ({eligibleStudents.length})
              </span>
            </TabsTrigger>
            <TabsTrigger value="spreadsheet" className="gap-1.5">
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span className="truncate">
                CSV / Excel
                <span className="sr-only sm:not-sr-only"> Upload</span>
              </span>
            </TabsTrigger>
          </TabsList>

          {/* ── Tab 1: Live Score Matrix ── */}
          <TabsContent value="matrix">
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">
                    {selectedClass} — {activeSubject?.name || "Select Subject"}
                  </CardTitle>
                  <CardDescription>
                    Showing {eligibleStudents.length} eligible student
                    {eligibleStudents.length === 1 ? "" : "s"} (filtered
                    automatically by SSS stream where applicable).
                  </CardDescription>
                </div>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      disabled={
                        submitting ||
                        !selectedSubjectId ||
                        eligibleStudents.length === 0
                      }
                      className="gap-2 w-full sm:w-auto"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      Save Class Scores
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirm Bulk Save</AlertDialogTitle>
                      <AlertDialogDescription>
                        Save all entered{" "}
                        <strong>{activeSubject?.name}</strong> scores for{" "}
                        <strong>{selectedClass}</strong>? Student summaries will
                        recompute automatically across all subjects.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={(e) => {
                          e.preventDefault();
                          handleSubmitMatrix();
                        }}
                      >
                        Save Now
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardHeader>

              <CardContent>
                {eligibleStudents.length === 0 || !selectedSubjectId ? (
                  <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                    {!selectedSubjectId
                      ? "No assigned subjects available for this class."
                      : `No eligible students enrolled in ${selectedClass}.`}
                  </div>
                ) : (
                  <Table ariaLabel="Bulk student score grid">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="sticky left-0 z-20 min-w-[180px] bg-card shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)]">
                          Student
                        </TableHead>
                        <TableHead className="w-28 text-center">
                          1st Test (20)
                        </TableHead>
                        <TableHead className="w-28 text-center">
                          2nd Test (20)
                        </TableHead>
                        <TableHead className="w-28 text-center">
                          Exam (60)
                        </TableHead>
                        <TableHead className="w-20 text-center">Total</TableHead>
                        <TableHead className="w-20 text-center">Grade</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {eligibleStudents.map((stu) => {
                        const cell = matrix[
                          `${stu.studentId}::${selectedSubjectId}`
                        ] || { firstTest: "", secondTest: "", exam: "" };
                        const t1 = parseStrictOptionalNumber(cell.firstTest).value;
                        const t2 = parseStrictOptionalNumber(cell.secondTest).value;
                        const ex = parseStrictOptionalNumber(cell.exam).value;
                        const calc = calculateSubjectResult(t1, t2, ex);
                        const invalid =
                          (t1 !== null && (t1 < 0 || t1 > 20)) ||
                          (t2 !== null && (t2 < 0 || t2 > 20)) ||
                          (ex !== null && (ex < 0 || ex > 60));

                        return (
                          <TableRow
                            key={stu.studentId}
                            className={invalid ? "bg-destructive/5" : undefined}
                          >
                            <TableCell className="sticky left-0 z-10 bg-card shadow-[2px_0_6px_-2px_rgba(0,0,0,0.08)]">
                              <p className="font-semibold text-foreground">
                                {stu.lastName}, {stu.firstName}
                              </p>
                              <p className="text-xs font-mono text-muted-foreground">
                                {stu.studentId}
                                {stu.studentType
                                  ? ` · ${formatStream(stu.studentType)}`
                                  : ""}
                              </p>
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={0}
                                max={20}
                                step="0.5"
                                value={cell.firstTest}
                                onChange={(e) =>
                                  updateMatrixCell(
                                    stu.studentId,
                                    selectedSubjectId,
                                    "firstTest",
                                    e.target.value
                                  )
                                }
                                placeholder="—"
                                className="h-9 text-center tabular-nums"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={0}
                                max={20}
                                step="0.5"
                                value={cell.secondTest}
                                onChange={(e) =>
                                  updateMatrixCell(
                                    stu.studentId,
                                    selectedSubjectId,
                                    "secondTest",
                                    e.target.value
                                  )
                                }
                                placeholder="—"
                                className="h-9 text-center tabular-nums"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={0}
                                max={60}
                                step="0.5"
                                value={cell.exam}
                                onChange={(e) =>
                                  updateMatrixCell(
                                    stu.studentId,
                                    selectedSubjectId,
                                    "exam",
                                    e.target.value
                                  )
                                }
                                placeholder="—"
                                className="h-9 text-center tabular-nums"
                              />
                            </TableCell>
                            <TableCell className="text-center font-bold tabular-nums">
                              {calc.total !== null ? calc.total : "—"}
                            </TableCell>
                            <TableCell className="text-center">
                              {calc.grade ? (
                                <Badge
                                  variant={
                                    calc.grade === "A"
                                      ? "success"
                                      : calc.grade === "B"
                                        ? "default"
                                        : calc.grade === "C"
                                          ? "warning"
                                          : "destructive"
                                  }
                                >
                                  {calc.grade}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Tab 2: CSV / Excel Import ── */}
          <TabsContent value="spreadsheet">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Import Scores from CSV or Excel (.xlsx)
                </CardTitle>
                <CardDescription>
                  Download a pre-populated template for{" "}
                  <strong>{selectedClass}</strong> ({activeSubject?.name}),
                  enter scores offline in Excel or Google Sheets, then upload to
                  validate and commit.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!activeSubject}
                    onClick={() => handleDownloadTemplate("xlsx")}
                    className="gap-1.5"
                  >
                    <Download className="h-4 w-4" />
                    Download Pre-filled Excel (.xlsx)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!activeSubject}
                    onClick={() => handleDownloadTemplate("csv")}
                    className="gap-1.5"
                  >
                    <Download className="h-4 w-4" />
                    Download Pre-filled CSV (.csv)
                  </Button>
                </div>

                <div className="rounded-xl border-2 border-dashed border-border bg-muted/30 p-6 text-center space-y-3">
                  <FileSpreadsheet className="h-8 w-8 mx-auto text-primary" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {sheetFileName || "Upload completed .csv or .xlsx score sheet"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Columns: Card ID, 1st Test (20), 2nd Test (20), Exam (60).
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xlsx"
                    onChange={handleSheetUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!activeSubject}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose Score Sheet
                  </Button>
                </div>

                {importedPreview.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="success">
                          {validSheetRows.length} Ready
                        </Badge>
                        {importedPreview.length - validSheetRows.length > 0 && (
                          <Badge variant="destructive">
                            {importedPreview.length - validSheetRows.length}{" "}
                            Skipped / Invalid
                          </Badge>
                        )}
                      </div>
                      <Button
                        type="button"
                        onClick={handleSubmitSheet}
                        disabled={submitting || validSheetRows.length === 0}
                        className="gap-2"
                      >
                        {submitting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        Upload {validSheetRows.length} Valid Scores
                      </Button>
                    </div>

                    <Table ariaLabel="Imported scores preview">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Card ID</TableHead>
                          <TableHead>Student</TableHead>
                          <TableHead className="text-center">1st Test</TableHead>
                          <TableHead className="text-center">2nd Test</TableHead>
                          <TableHead className="text-center">Exam</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importedPreview.map((r) => (
                          <TableRow key={r.rowNum}>
                            <TableCell className="font-mono text-xs">
                              {r.studentId || "—"}
                            </TableCell>
                            <TableCell className="font-medium">
                              {r.studentName}
                            </TableCell>
                            <TableCell className="text-center tabular-nums">
                              {r.firstTest ?? "—"}
                            </TableCell>
                            <TableCell className="text-center tabular-nums">
                              {r.secondTest ?? "—"}
                            </TableCell>
                            <TableCell className="text-center tabular-nums">
                              {r.exam ?? "—"}
                            </TableCell>
                            <TableCell>
                              {r.error ? (
                                <Badge variant="destructive" className="gap-1">
                                  <AlertTriangle className="h-3 w-3" />
                                  {r.error}
                                </Badge>
                              ) : (
                                <Badge variant="success" className="gap-1">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Valid
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
