"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  Pencil,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  ArrowUpCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
import EditStudentModal, { type EditableStudent } from "@/components/ui/EditStudentModal";
import DeleteConfirmModal from "@/components/ui/DeleteConfirmModal";
import { SCHOOL_CLASSES, formatStream, formatTerm, formatScore } from "@/lib/constants";

export interface StudentListItem {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  gender?: string | null;
  class: string;
  studentType: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  createdAt: string;
  hasActiveResult: boolean;
  activeAverage: number | null;
}

interface Props {
  initialStudents: StudentListItem[];
  initialClassFilter?: string;
  activeSession: { id: string; year: string; term: string } | null;
}

export default function ViewStudentsClient({
  initialStudents,
  initialClassFilter = "",
  activeSession,
}: Props) {
  const router = useRouter();
  const [students, setStudents] = useState<StudentListItem[]>(initialStudents);
  const [selectedClass, setSelectedClass] = useState<string>(
    initialClassFilter || "ALL"
  );
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  // Modals & selection
  const [editTarget, setEditTarget] = useState<EditableStudent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentListItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [promoteTargetClass, setPromoteTargetClass] = useState<string>("JSS 2");
  const [promoting, setPromoting] = useState(false);

  // Always sync with refreshed server props
  useEffect(() => {
    setStudents(initialStudents);
  }, [initialStudents]);

  const fetchFreshStudents = useCallback(async (classFilter = selectedClass) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ portalRole: "ADMIN" });
      if (classFilter && classFilter !== "ALL") {
        params.set("class", classFilter);
      }
      const res = await fetch(`/api/students?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
      }
    } catch {
      toast.error("Failed to refresh student directory");
    } finally {
      setLoading(false);
    }
  }, [selectedClass]);

  const handleClassChange = (val: string) => {
    setSelectedClass(val);
    setSelectedIds(new Set());
    fetchFreshStudents(val);
  };

  const filteredStudents = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClass !== "ALL" && s.class !== selectedClass) return false;
      if (statusFilter === "UPLOADED" && !s.hasActiveResult) return false;
      if (statusFilter === "PENDING" && s.hasActiveResult) return false;
      if (!q) return true;
      return (
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        (s.guardianName || "").toLowerCase().includes(q)
      );
    });
  }, [students, selectedClass, statusFilter, search]);

  const allVisibleSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => selectedIds.has(s.studentId));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredStudents.map((s) => s.studentId)));
    }
  };

  const toggleSelectOne = (studentId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  const handleBulkPromote = async () => {
    if (selectedIds.size === 0) return;
    setPromoting(true);
    try {
      const res = await fetch("/api/students/promote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentIds: Array.from(selectedIds),
          targetClass: promoteTargetClass,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to promote students");
        return;
      }
      toast.success(data.message || "Students promoted");
      setSelectedIds(new Set());
      await fetchFreshStudents(selectedClass);
      router.refresh();
    } catch {
      toast.error("Network error while promoting students");
    } finally {
      setPromoting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch("/api/students/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: deleteTarget.studentId,
        confirmation: "DELETE",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to delete student");
    }
    toast.success(`Deleted ${deleteTarget.firstName} ${deleteTarget.lastName}`);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(deleteTarget.studentId);
      return next;
    });
    // Optimistically remove AND fetch fresh from server + revalidate RSC
    setStudents((prev) =>
      prev.filter((s) => s.studentId !== deleteTarget.studentId)
    );
    await fetchFreshStudents(selectedClass);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Students Directory
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {activeSession
              ? `Showing active result status for ${activeSession.year} (${formatTerm(activeSession.term)}).`
              : "Manage student profiles, class placements, and academic records."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchFreshStudents(selectedClass)}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/admin-portal/students/create">
              <UserPlus className="h-4 w-4" />
              Add / Bulk Import Students
            </Link>
          </Button>
        </div>
      </div>

      {/* Filters & Bulk Promotion Bar */}
      <Card className="py-4">
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, Card ID, or guardian..."
                className="pl-9"
              />
            </div>

            <div className="sm:col-span-4">
              <Select value={selectedClass} onValueChange={handleClassChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Classes</SelectItem>
                  {SCHOOL_CLASSES.map((cls) => (
                    <SelectItem key={cls} value={cls}>
                      {cls}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-3">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Result status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Result Status</SelectItem>
                  <SelectItem value="UPLOADED">Results Uploaded</SelectItem>
                  <SelectItem value="PENDING">Pending Results</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedIds.size > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary/10 border border-primary/20 px-4 py-2.5">
              <span className="text-xs sm:text-sm font-semibold text-foreground">
                {selectedIds.size} student{selectedIds.size === 1 ? "" : "s"}{" "}
                selected
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={promoteTargetClass}
                  onValueChange={setPromoteTargetClass}
                >
                  <SelectTrigger className="w-32 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SCHOOL_CLASSES.map((cls) => (
                      <SelectItem key={cls} value={cls}>
                        {cls}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  onClick={handleBulkPromote}
                  disabled={promoting}
                  className="gap-1.5"
                >
                  {promoting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                  )}
                  Promote Selected
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Students Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base sm:text-lg">
            Showing {filteredStudents.length} Student
            {filteredStudents.length === 1 ? "" : "s"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredStudents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
              No students match the current filters.
            </div>
          ) : (
            <Table ariaLabel="Students list">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allVisibleSelected}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Select all visible students"
                    />
                  </TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Active Term Result</TableHead>
                  <TableHead>Guardian</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.has(student.studentId)}
                        onCheckedChange={() =>
                          toggleSelectOne(student.studentId)
                        }
                        aria-label={`Select ${student.firstName} ${student.lastName}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/admin-portal/students/${student.studentId}`}
                        className="font-semibold text-foreground hover:text-primary transition-colors block"
                      >
                        {student.firstName} {student.lastName}
                      </Link>
                      <span className="text-xs font-mono text-muted-foreground">
                        {student.studentId}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant="secondary">{student.class}</Badge>
                      {student.studentType && (
                        <Badge variant="outline" className="ml-1.5 text-[11px]">
                          {formatStream(student.studentType)}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {student.hasActiveResult ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Uploaded
                          {student.activeAverage !== null
                            ? ` (${formatScore(student.activeAverage, "%")})`
                            : ""}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <p className="font-medium text-foreground">
                        {student.guardianName || "—"}
                      </p>
                      {student.guardianPhone && (
                        <p className="text-muted-foreground">
                          {student.guardianPhone}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          aria-label={`View ${student.firstName}`}
                        >
                          <Link
                            href={`/admin-portal/students/${student.studentId}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${student.firstName}`}
                          onClick={() => setEditTarget(student)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${student.firstName}`}
                          onClick={() => setDeleteTarget(student)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <EditStudentModal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        student={editTarget}
        onSuccess={() => {
          fetchFreshStudents(selectedClass);
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Student Account"
        itemName={
          deleteTarget
            ? `${deleteTarget.firstName} ${deleteTarget.lastName} (${deleteTarget.studentId})`
            : ""
        }
        warningMessage="This permanently removes the student and all of their results, attendance, and social behaviour records."
      />
    </div>
  );
}
