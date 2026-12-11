"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Save,
  Loader2,
  CheckCircle2,
  Info,
  Trash2,
  FileCheck2,
  ShieldAlert,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { SingleResultFormSkeleton } from "@/components/portals/skeletons";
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
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  formatEvaluation,
  formatStream,
  EVALUATIONS,
} from "@/lib/constants";
import { calculateSubjectResult, calculateResultSummary } from "@/lib/grading";
import { BEHAVIOUR_KEYS, RatingLabel } from "@/lib/rating";

export interface EditorStudentOption {
  studentId: string;
  firstName: string;
  lastName: string;
  class: string;
  studentType: string | null;
}

export interface EditorSessionOption {
  id: string;
  year: string;
  term: string;
  isActive: boolean;
}

interface ScoreEntry {
  firstTest: string;
  secondTest: string;
  exam: string;
}

interface Props {
  role: "ADMIN" | "TEACHER";
  mode: "upload" | "edit";
  students: EditorStudentOption[];
  sessions: EditorSessionOption[];
  initialStudentId?: string;
  initialSessionId?: string;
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

const RATINGS = ["EXCELLENT", "GOOD", "AVERAGE", "POOR", "VERY_POOR"] as const;

function parseOptionalNumber(val: string): number | null {
  const trimmed = val.trim();
  if (trimmed === "") return null;
  const num = Number(trimmed);
  return Number.isNaN(num) ? null : num;
}

function emptyBehaviour(): Record<string, string> {
  const obj: Record<string, string> = {};
  for (const k of BEHAVIOUR_KEYS) obj[k] = "NONE";
  return obj;
}

function emptyAttendance() {
  return {
    schoolOpened: "",
    schoolPresent: "",
    sportOpened: "",
    sportPresent: "",
    othersOpened: "",
    othersPresent: "",
    organizedActivitiesOpened: "",
    organizedActivitiesPresent: "",
    remark: "",
  };
}

function emptySummary() {
  return {
    noInClass: "",
    evaluation: "NONE",
    classTeacherComment: "",
    headTeacherComment: "",
    nextTermFees: "",
    outstandingFees: "",
    books: "",
    nextTermBegins: "",
    parentName: "",
  };
}

export function SingleResultEditor({
  role,
  mode,
  students,
  sessions,
  initialStudentId = "",
  initialSessionId = "",
}: Props) {
  const router = useRouter();
  const defaultSession =
    initialSessionId ||
    sessions.find((s) => s.isActive)?.id ||
    sessions[0]?.id ||
    "";

  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [studentSearch, setStudentSearch] = useState<string>("");
  const [selectedSessionId, setSelectedSessionId] = useState<string>(defaultSession);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(initialStudentId);

  const [loadingRecord, setLoadingRecord] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [hasExistingResults, setHasExistingResults] = useState(false);
  const [subjects, setSubjects] = useState<
    { id: string; name: string; stream: string | null }[]
  >([]);
  const [scores, setScores] = useState<Record<string, ScoreEntry>>({});
  const [behaviour, setBehaviour] = useState<Record<string, string>>(emptyBehaviour);
  const [attendance, setAttendance] = useState(emptyAttendance);
  const [summaryFields, setSummaryFields] = useState(emptySummary);
  const [permissions, setPermissions] = useState({
    canEditSession: true,
    canEditHomeroom: role === "ADMIN",
    canEditAdminFields: role === "ADMIN",
  });
  const loadAbortRef = React.useRef<AbortController | null>(null);
  const [lastSaved, setLastSaved] = useState<{
    studentName: string;
    average: number | null;
    remark: string | null;
    subjectsRecorded: number;
  } | null>(null);

  const availableClasses = React.useMemo(
    () => Array.from(new Set(students.map((s) => s.class))).sort(),
    [students]
  );

  const filteredStudents = React.useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== "ALL" && s.class !== classFilter) return false;
      if (!q) return true;
      return (
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q)
      );
    });
  }, [students, classFilter, studentSearch]);

  const currentStudentIndex = React.useMemo(
    () => filteredStudents.findIndex((s) => s.studentId === selectedStudentId),
    [filteredStudents, selectedStudentId]
  );

  const goToAdjacentStudent = (delta: -1 | 1) => {
    if (filteredStudents.length === 0) return;
    if (currentStudentIndex === -1) {
      setSelectedStudentId(filteredStudents[0].studentId);
      return;
    }
    const nextIdx = currentStudentIndex + delta;
    if (nextIdx >= 0 && nextIdx < filteredStudents.length) {
      setSelectedStudentId(filteredStudents[nextIdx].studentId);
    }
  };

  const selectedStudent = React.useMemo(
    () => students.find((s) => s.studentId === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  // Load existing results + authorized subjects whenever (student, session) changes
  const loadStudentSession = useCallback(
    async (studentId: string, sessionId: string) => {
      if (loadAbortRef.current) {
        loadAbortRef.current.abort();
      }
      if (!studentId || !sessionId) {
        setSubjects([]);
        setScores({});
        setHasExistingResults(false);
        setLastSaved(null);
        return;
      }

      const controller = new AbortController();
      loadAbortRef.current = controller;

      setLoadingRecord(true);
      setLastSaved(null);
      try {
        const params = new URLSearchParams({
          studentId,
          sessionId,
          portalRole: role,
        });
        const res = await fetch(`/api/results/get?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await res.json();

        if (controller.signal.aborted) return;

        if (!res.ok) {
          toast.error(data.error || "Could not load student results");
          setSubjects([]);
          setScores({});
          return;
        }

        const loadedSubjects: { id: string; name: string; stream: string | null }[] =
          data.subjects || [];
        setSubjects(loadedSubjects);
        setHasExistingResults(Boolean(data.hasExistingResults));
        setPermissions(
          data.permissions || {
            canEditSession: true,
            canEditHomeroom: role === "ADMIN",
            canEditAdminFields: role === "ADMIN",
          }
        );

        const nextScores: Record<string, ScoreEntry> = {};
        for (const s of loadedSubjects) {
          nextScores[s.id] = { firstTest: "", secondTest: "", exam: "" };
        }
        for (const r of data.results || []) {
          if (nextScores[r.subjectId]) {
            nextScores[r.subjectId] = {
              firstTest:
                r.firstTest !== null && r.firstTest !== undefined
                  ? String(r.firstTest)
                  : "",
              secondTest:
                r.secondTest !== null && r.secondTest !== undefined
                  ? String(r.secondTest)
                  : "",
              exam:
                r.exam !== null && r.exam !== undefined ? String(r.exam) : "",
            };
          }
        }
        setScores(nextScores);

        const nextBehaviour = emptyBehaviour();
        if (data.socialBehaviour) {
          for (const k of BEHAVIOUR_KEYS) {
            nextBehaviour[k] = data.socialBehaviour[k] || "NONE";
          }
        }
        setBehaviour(nextBehaviour);

        const a = data.attendance;
        setAttendance({
          schoolOpened: a?.schoolOpened != null ? String(a.schoolOpened) : "",
          schoolPresent: a?.schoolPresent != null ? String(a.schoolPresent) : "",
          sportOpened: a?.sportOpened != null ? String(a.sportOpened) : "",
          sportPresent: a?.sportPresent != null ? String(a.sportPresent) : "",
          othersOpened: a?.othersOpened != null ? String(a.othersOpened) : "",
          othersPresent: a?.othersPresent != null ? String(a.othersPresent) : "",
          organizedActivitiesOpened:
            a?.organizedActivitiesOpened != null
              ? String(a.organizedActivitiesOpened)
              : "",
          organizedActivitiesPresent:
            a?.organizedActivitiesPresent != null
              ? String(a.organizedActivitiesPresent)
              : "",
          remark: a?.remark || "",
        });

        const sum = data.resultSummary;
        setSummaryFields({
          noInClass: sum?.noInClass != null ? String(sum.noInClass) : "",
          evaluation: sum?.evaluation || "NONE",
          classTeacherComment: sum?.classTeacherComment || "",
          headTeacherComment: sum?.headTeacherComment || "",
          nextTermFees: sum?.nextTermFees || "",
          outstandingFees: sum?.outstandingFees || "",
          books: sum?.books || "",
          nextTermBegins: sum?.nextTermBegins || "",
          parentName: sum?.parentName || "",
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        toast.error("Network error loading student records");
      } finally {
        if (!controller.signal.aborted) {
          setLoadingRecord(false);
        }
      }
    },
    [role]
  );

  useEffect(() => {
    if (selectedStudentId && selectedSessionId) {
      loadStudentSession(selectedStudentId, selectedSessionId);
    } else {
      setLastSaved(null);
    }
    return () => {
      if (loadAbortRef.current) {
        loadAbortRef.current.abort();
      }
    };
  }, [selectedStudentId, selectedSessionId, loadStudentSession]);

  const updateScoreField = (
    subjectId: string,
    field: keyof ScoreEntry,
    value: string
  ) => {
    setScores((prev) => ({
      ...prev,
      [subjectId]: {
        ...(prev[subjectId] || { firstTest: "", secondTest: "", exam: "" }),
        [field]: value,
      },
    }));
  };

  // Live preview of subject totals & overall average
  const liveSubjectStats = React.useMemo(() => {
    const map: Record<
      string,
      { total: number | null; grade: string | null; invalid: boolean }
    > = {};
    const totals: (number | null)[] = [];

    for (const s of subjects) {
      const entry = scores[s.id] || { firstTest: "", secondTest: "", exam: "" };
      const t1 = parseOptionalNumber(entry.firstTest);
      const t2 = parseOptionalNumber(entry.secondTest);
      const ex = parseOptionalNumber(entry.exam);

      const invalid =
        (t1 !== null && (t1 < 0 || t1 > 20)) ||
        (t2 !== null && (t2 < 0 || t2 > 20)) ||
        (ex !== null && (ex < 0 || ex > 60));

      const calc = calculateSubjectResult(t1, t2, ex);
      map[s.id] = { total: calc.total, grade: calc.grade, invalid };
      totals.push(calc.total);
    }

    return { map, summary: calculateResultSummary(totals) };
  }, [subjects, scores]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !selectedSessionId) {
      toast.error("Select both a session and a student first.");
      return;
    }

    if (!permissions.canEditSession) {
      toast.error(
        "This session is closed. Only an Administrator can edit past session results."
      );
      return;
    }

    // Validate integer fields (attendance & noInClass) before POST
    if (permissions.canEditHomeroom) {
      const intChecks: [string, string][] = [
        ["No. in Class", summaryFields.noInClass],
        ["School Days Opened", attendance.schoolOpened],
        ["School Days Present", attendance.schoolPresent],
        ["Sport Days Opened", attendance.sportOpened],
        ["Sport Days Present", attendance.sportPresent],
        ["Other Activities Opened", attendance.othersOpened],
        ["Other Activities Present", attendance.othersPresent],
        ["Organized Activities Opened", attendance.organizedActivitiesOpened],
        ["Organized Activities Present", attendance.organizedActivitiesPresent],
      ];
      for (const [label, raw] of intChecks) {
        const parsed = parseOptionalNumber(raw);
        if (parsed !== null && (!Number.isInteger(parsed) || parsed < 0)) {
          toast.error(`${label} must be a whole number (0 or greater).`);
          return;
        }
      }
    }

    // Validate ranges before POST
    for (const s of subjects) {
      if (liveSubjectStats.map[s.id]?.invalid) {
        toast.error(
          `Invalid score in ${s.name}: Tests must be 0–20 and Exam must be 0–60.`
        );
        return;
      }
    }

    const payloadResults = subjects.map((s) => {
      const entry = scores[s.id] || { firstTest: "", secondTest: "", exam: "" };
      return {
        subjectId: s.id,
        firstTest: parseOptionalNumber(entry.firstTest),
        secondTest: parseOptionalNumber(entry.secondTest),
        exam: parseOptionalNumber(entry.exam),
      };
    });

    const payload: Record<string, unknown> = {
      studentId: selectedStudentId,
      sessionId: selectedSessionId,
      portalRole: role,
      results: payloadResults,
    };

    if (permissions.canEditHomeroom) {
      const cleanedBehaviour: Record<string, string | null> = {};
      for (const k of BEHAVIOUR_KEYS) {
        cleanedBehaviour[k] = behaviour[k] === "NONE" ? null : behaviour[k];
      }
      payload.socialBehaviour = cleanedBehaviour;
      payload.attendance = {
        schoolOpened: parseOptionalNumber(attendance.schoolOpened),
        schoolPresent: parseOptionalNumber(attendance.schoolPresent),
        sportOpened: parseOptionalNumber(attendance.sportOpened),
        sportPresent: parseOptionalNumber(attendance.sportPresent),
        othersOpened: parseOptionalNumber(attendance.othersOpened),
        othersPresent: parseOptionalNumber(attendance.othersPresent),
        organizedActivitiesOpened: parseOptionalNumber(
          attendance.organizedActivitiesOpened
        ),
        organizedActivitiesPresent: parseOptionalNumber(
          attendance.organizedActivitiesPresent
        ),
        remark: attendance.remark.trim() || null,
      };
      payload.noInClass = parseOptionalNumber(summaryFields.noInClass);
      payload.evaluation =
        summaryFields.evaluation === "NONE" ? null : summaryFields.evaluation;
      payload.classTeacherComment =
        summaryFields.classTeacherComment.trim() || null;
    }

    if (permissions.canEditAdminFields) {
      payload.headTeacherComment =
        summaryFields.headTeacherComment.trim() || null;
      payload.nextTermFees = summaryFields.nextTermFees.trim() || null;
      payload.outstandingFees = summaryFields.outstandingFees.trim() || null;
      payload.books = summaryFields.books.trim() || null;
      payload.nextTermBegins = summaryFields.nextTermBegins.trim() || null;
      payload.parentName = summaryFields.parentName.trim() || null;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/results/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Failed to save results");
        return;
      }

      toast.success(data.message || "Results saved successfully");
      const anyScoreSubmitted = payloadResults.some(
        (r) => r.firstTest !== null || r.secondTest !== null || r.exam !== null
      );
      setHasExistingResults(anyScoreSubmitted || permissions.canEditHomeroom);
      setLastSaved({
        studentName: data.student,
        average: data.summary?.calculatedAverage ?? null,
        remark: data.summary?.systemRemark ?? null,
        subjectsRecorded: data.summary?.totalSubjectsRecorded ?? 0,
      });
      router.refresh();
    } catch {
      toast.error("Network error while saving results");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedStudentId || !selectedSessionId) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/results/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudentId,
          sessionId: selectedSessionId,
          portalRole: role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to delete results");
        return;
      }
      toast.success(data.message || "Results deleted");
      await loadStudentSession(selectedStudentId, selectedSessionId);
      router.refresh();
    } catch {
      toast.error("Network error while deleting results");
    } finally {
      setDeleting(false);
    }
  };

  const portalPrefix = role === "ADMIN" ? "/admin-portal" : "/teacher-portal";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {mode === "edit" ? "Edit Student Results" : "Upload Student Results"}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {role === "TEACHER"
            ? "You can enter and update scores strictly for your assigned classes and subjects."
            : "Enter or update subject scores, attendance, social behaviour, and official report card details."}
        </p>
      </div>

      {/* ── Selection Controls ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Select Session &amp; Student</CardTitle>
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
            <Label>Filter by Class</Label>
            <Select
              value={classFilter}
              onValueChange={(val) => {
                setClassFilter(val);
                if (
                  val !== "ALL" &&
                  selectedStudent &&
                  selectedStudent.class !== val
                ) {
                  setSelectedStudentId("");
                  setLastSaved(null);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Available Classes</SelectItem>
                {availableClasses.map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="single-result-student-search">
              Student ({filteredStudents.length})
            </Label>
            <div className="flex items-center gap-1.5">
              <div className="flex-1 min-w-0">
                <Select
                  value={selectedStudentId}
                  onValueChange={setSelectedStudentId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose student..." />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredStudents.map((stu) => (
                      <SelectItem key={stu.studentId} value={stu.studentId}>
                        {stu.lastName}, {stu.firstName} ({stu.class} · {stu.studentId})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-9 shrink-0"
                title="Previous student"
                aria-label="Previous student"
                disabled={currentStudentIndex <= 0}
                onClick={() => goToAdjacentStudent(-1)}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-9 shrink-0"
                title="Next student"
                aria-label="Next student"
                disabled={
                  filteredStudents.length === 0 ||
                  (currentStudentIndex !== -1 &&
                    currentStudentIndex >= filteredStudents.length - 1)
                }
                onClick={() => goToAdjacentStudent(1)}
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="relative pt-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-[calc(50%+2px)] size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="single-result-student-search"
                type="search"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Quick filter student name or Card ID..."
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Save Success Banner ── */}
      {lastSaved && (
        <div className="rounded-2xl border border-success/30 bg-success/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-foreground">
                Saved results for {lastSaved.studentName}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {lastSaved.subjectsRecorded} subject(s) compiled · Average:{" "}
                <strong>
                  {lastSaved.average !== null ? `${lastSaved.average}%` : "—"}
                </strong>
                {lastSaved.remark ? ` — ${lastSaved.remark}` : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button asChild size="sm" variant="outline">
              <Link href={`${portalPrefix}/students/${selectedStudentId}`}>
                View Profile
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                if (
                  currentStudentIndex >= 0 &&
                  currentStudentIndex < filteredStudents.length - 1
                ) {
                  goToAdjacentStudent(1);
                } else {
                  setSelectedStudentId("");
                  setLastSaved(null);
                }
              }}
              className="gap-1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Next Student
            </Button>
          </div>
        </div>
      )}

      {/* ── Shape-Matched Loading Skeleton ── */}
      {loadingRecord && <SingleResultFormSkeleton />}

      {/* ── Main Editor Form ── */}
      {!loadingRecord && selectedStudent && selectedSessionId && (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <FileCheck2 className="h-4 w-4 text-primary" />
              <span className="font-semibold text-foreground">
                {selectedStudent.firstName} {selectedStudent.lastName}
              </span>
              <Badge variant="secondary">{selectedStudent.class}</Badge>
              {selectedStudent.studentType && (
                <Badge variant="outline">
                  {formatStream(selectedStudent.studentType)}
                </Badge>
              )}
              {hasExistingResults ? (
                <Badge variant="success">Existing Result Loaded (Editing)</Badge>
              ) : (
                <Badge variant="warning">No Saved Result Yet (New Entry)</Badge>
              )}
            </div>

            {hasExistingResults && permissions.canEditSession && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5"
                    disabled={deleting}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {role === "ADMIN"
                      ? "Delete Term Result"
                      : permissions.canEditHomeroom
                        ? "Clear My Scores & Homeroom Data"
                        : "Clear My Subject Scores"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete recorded results?</AlertDialogTitle>
                    <AlertDialogDescription>
                      {role === "ADMIN"
                        ? `This removes all scores, attendance, social behaviour, and the compiled summary for ${selectedStudent.firstName} ${selectedStudent.lastName} in this session.`
                        : permissions.canEditHomeroom
                          ? `This clears your assigned subject scores plus homeroom attendance, social behaviour, and your class teacher comment for ${selectedStudent.firstName} ${selectedStudent.lastName}. Other teachers' subjects and Head Teacher/fee fields will be preserved.`
                          : `This deletes only the subject scores for your assigned subjects for ${selectedStudent.firstName} ${selectedStudent.lastName} in this session.`}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={(e) => {
                        e.preventDefault();
                        handleDelete();
                      }}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {deleting ? "Deleting..." : "Confirm Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>

          {!permissions.canEditSession && (
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-sm text-foreground flex items-center gap-2.5">
              <ShieldAlert className="h-4 w-4 text-warning shrink-0" />
              <span>
                This academic session is closed. Only an Administrator can edit
                or delete historical session records.
              </span>
            </div>
          )}

          {/* ── Subject Scores Table ── */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  Subject Scores ({subjects.length})
                </CardTitle>
                <CardDescription>
                  1st Test (max 20) · 2nd Test (max 20) · Exam (max 60). Blank rows
                  are skipped automatically.
                </CardDescription>
              </div>
              {liveSubjectStats.summary.grade && (
                <Badge variant="default" className="text-xs py-1 px-2.5">
                  Preview Avg: {liveSubjectStats.summary.percentageAvg}% (
                  {liveSubjectStats.summary.grade})
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              {subjects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-warning" />
                  <span>
                    You have no subjects assigned for {selectedStudent.class}.
                    Contact the Administrator to update your class/subject
                    assignments.
                  </span>
                </div>
              ) : (
                <Table ariaLabel="Subject scores input table">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject</TableHead>
                      <TableHead className="w-28 text-center">
                        1st Test (20)
                      </TableHead>
                      <TableHead className="w-28 text-center">
                        2nd Test (20)
                      </TableHead>
                      <TableHead className="w-28 text-center">
                        Exam (60)
                      </TableHead>
                      <TableHead className="w-24 text-center">Total</TableHead>
                      <TableHead className="w-20 text-center">Grade</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjects.map((subject) => {
                      const entry = scores[subject.id] || {
                        firstTest: "",
                        secondTest: "",
                        exam: "",
                      };
                      const stat = liveSubjectStats.map[subject.id];
                      return (
                        <TableRow
                          key={subject.id}
                          className={
                            stat?.invalid ? "bg-destructive/5" : undefined
                          }
                        >
                          <TableCell className="font-medium text-foreground">
                            {subject.name}
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              max={20}
                              step="0.5"
                              value={entry.firstTest}
                              onChange={(e) =>
                                updateScoreField(
                                  subject.id,
                                  "firstTest",
                                  e.target.value
                                )
                              }
                              placeholder="—"
                              className="h-9 text-center tabular-nums"
                              aria-label={`${subject.name} 1st Test`}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              max={20}
                              step="0.5"
                              value={entry.secondTest}
                              onChange={(e) =>
                                updateScoreField(
                                  subject.id,
                                  "secondTest",
                                  e.target.value
                                )
                              }
                              placeholder="—"
                              className="h-9 text-center tabular-nums"
                              aria-label={`${subject.name} 2nd Test`}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              max={60}
                              step="0.5"
                              value={entry.exam}
                              onChange={(e) =>
                                updateScoreField(
                                  subject.id,
                                  "exam",
                                  e.target.value
                                )
                              }
                              placeholder="—"
                              className="h-9 text-center tabular-nums"
                              aria-label={`${subject.name} Exam`}
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold tabular-nums">
                            {stat?.total !== null && stat?.total !== undefined
                              ? stat.total
                              : "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            {stat?.grade ? (
                              <Badge
                                variant={
                                  stat.grade === "A"
                                    ? "success"
                                    : stat.grade === "B"
                                      ? "default"
                                      : stat.grade === "C"
                                        ? "warning"
                                        : "destructive"
                                }
                              >
                                {stat.grade}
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

          {/* ── Homeroom / Form Teacher & Admin Sections ── */}
          {permissions.canEditHomeroom ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Social Behaviour */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Social Behaviour &amp; Conduct
                    </CardTitle>
                    <CardDescription>
                      Rate student conduct traits (optional)
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {BEHAVIOUR_KEYS.map((key) => (
                      <div key={key} className="space-y-1">
                        <Label className="text-xs">
                          {TRAIT_LABELS[key] || key}
                        </Label>
                        <Select
                          value={behaviour[key] || "NONE"}
                          onValueChange={(val) =>
                            setBehaviour((prev) => ({ ...prev, [key]: val }))
                          }
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="NONE">Not rated</SelectItem>
                            {RATINGS.map((r) => (
                              <SelectItem key={r} value={r}>
                                {RatingLabel[r]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Attendance */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Attendance Record</CardTitle>
                    <CardDescription>
                      Days opened vs days present across all school categories
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">School Opened</Label>
                        <Input
                          type="number"
                          min={0}
                          value={attendance.schoolOpened}
                          onChange={(e) =>
                            setAttendance((p) => ({
                              ...p,
                              schoolOpened: e.target.value,
                            }))
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">School Present</Label>
                        <Input
                          type="number"
                          min={0}
                          value={attendance.schoolPresent}
                          onChange={(e) =>
                            setAttendance((p) => ({
                              ...p,
                              schoolPresent: e.target.value,
                            }))
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Sport Opened</Label>
                        <Input
                          type="number"
                          min={0}
                          value={attendance.sportOpened}
                          onChange={(e) =>
                            setAttendance((p) => ({
                              ...p,
                              sportOpened: e.target.value,
                            }))
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Sport Present</Label>
                        <Input
                          type="number"
                          min={0}
                          value={attendance.sportPresent}
                          onChange={(e) =>
                            setAttendance((p) => ({
                              ...p,
                              sportPresent: e.target.value,
                            }))
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Activities Opened</Label>
                        <Input
                          type="number"
                          min={0}
                          value={attendance.organizedActivitiesOpened}
                          onChange={(e) =>
                            setAttendance((p) => ({
                              ...p,
                              organizedActivitiesOpened: e.target.value,
                            }))
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Activities Present</Label>
                        <Input
                          type="number"
                          min={0}
                          value={attendance.organizedActivitiesPresent}
                          onChange={(e) =>
                            setAttendance((p) => ({
                              ...p,
                              organizedActivitiesPresent: e.target.value,
                            }))
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Others Opened</Label>
                        <Input
                          type="number"
                          min={0}
                          value={attendance.othersOpened}
                          onChange={(e) =>
                            setAttendance((p) => ({
                              ...p,
                              othersOpened: e.target.value,
                            }))
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Others Present</Label>
                        <Input
                          type="number"
                          min={0}
                          value={attendance.othersPresent}
                          onChange={(e) =>
                            setAttendance((p) => ({
                              ...p,
                              othersPresent: e.target.value,
                            }))
                          }
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Attendance Remark</Label>
                      <Input
                        value={attendance.remark}
                        onChange={(e) =>
                          setAttendance((p) => ({
                            ...p,
                            remark: e.target.value,
                          }))
                        }
                        placeholder="e.g. Punctual and regular"
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Class Teacher & Summary Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Class Teacher Remarks &amp; Evaluation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Number in Class</Label>
                      <Input
                        type="number"
                        min={0}
                        value={summaryFields.noInClass}
                        onChange={(e) =>
                          setSummaryFields((p) => ({
                            ...p,
                            noInClass: e.target.value,
                          }))
                        }
                        placeholder="e.g. 32"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Overall Evaluation</Label>
                      <Select
                        value={summaryFields.evaluation}
                        onValueChange={(val) =>
                          setSummaryFields((p) => ({ ...p, evaluation: val }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Not selected</SelectItem>
                          {EVALUATIONS.map((ev) => (
                            <SelectItem key={ev} value={ev}>
                              {formatEvaluation(ev)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Class Teacher&apos;s Comment</Label>
                    <Textarea
                      value={summaryFields.classTeacherComment}
                      onChange={(e) =>
                        setSummaryFields((p) => ({
                          ...p,
                          classTeacherComment: e.target.value,
                        }))
                      }
                      placeholder="Write an encouraging, constructive comment..."
                    />
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="rounded-xl border border-border bg-muted/40 p-4 flex items-start gap-3 text-xs sm:text-sm text-muted-foreground">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>
                You are assigned as a <strong>Subject Teacher</strong> for{" "}
                {selectedStudent.class}. Attendance, social behaviour, and
                homeroom comments are managed by the Form Teacher and
                Administrators, and will remain safely preserved when you save
                your subject scores.
              </span>
            </div>
          )}

          {/* ── Admin-Only Report Card Fields ── */}
          {permissions.canEditAdminFields && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Administration &amp; Fees Information (Admin Only)
                </CardTitle>
                <CardDescription>
                  These fields appear on the official report sheet and are
                  restricted to Administrators.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Head Teacher&apos;s Comment</Label>
                  <Textarea
                    value={summaryFields.headTeacherComment}
                    onChange={(e) =>
                      setSummaryFields((p) => ({
                        ...p,
                        headTeacherComment: e.target.value,
                      }))
                    }
                    placeholder="Official Head Teacher remark..."
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Next Term Begins</Label>
                    <Input
                      value={summaryFields.nextTermBegins}
                      onChange={(e) =>
                        setSummaryFields((p) => ({
                          ...p,
                          nextTermBegins: e.target.value,
                        }))
                      }
                      placeholder="e.g. January 12, 2026"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Next Term Fees</Label>
                    <Input
                      value={summaryFields.nextTermFees}
                      onChange={(e) =>
                        setSummaryFields((p) => ({
                          ...p,
                          nextTermFees: e.target.value,
                        }))
                      }
                      placeholder="e.g. ₦85,000"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Outstanding Fees</Label>
                    <Input
                      value={summaryFields.outstandingFees}
                      onChange={(e) =>
                        setSummaryFields((p) => ({
                          ...p,
                          outstandingFees: e.target.value,
                        }))
                      }
                      placeholder="e.g. Nil"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Books / Materials</Label>
                    <Input
                      value={summaryFields.books}
                      onChange={(e) =>
                        setSummaryFields((p) => ({
                          ...p,
                          books: e.target.value,
                        }))
                      }
                      placeholder="Optional"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Parent / Guardian Name</Label>
                    <Input
                      value={summaryFields.parentName}
                      onChange={(e) =>
                        setSummaryFields((p) => ({
                          ...p,
                          parentName: e.target.value,
                        }))
                      }
                      placeholder="Optional"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Sticky Submit Bar ── */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button
              type="submit"
              size="lg"
              disabled={saving || (subjects.length === 0 && !permissions.canEditHomeroom)}
              className="w-full sm:w-auto gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Results...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {hasExistingResults ? "Update Results" : "Save Results"}
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
