"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Search, Eye, Upload, CheckCircle2, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { formatStream, formatTerm, formatScore } from "@/lib/constants";

interface StudentRow {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  class: string;
  studentType: string | null;
  hasActiveResult: boolean;
  activeAverage: number | null;
}

export default function TeacherStudentsClient({
  students,
  assignedClasses,
  activeSession,
}: {
  students: StudentRow[];
  assignedClasses: string[];
  activeSession: { id: string; year: string; term: string } | null;
}) {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== "ALL" && s.class !== classFilter) return false;
      if (!q) return true;
      return (
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q)
      );
    });
  }, [students, search, classFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Students
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {activeSession
            ? `Showing your designated students and upload status for ${activeSession.year} (${formatTerm(activeSession.term)}).`
            : "Students enrolled in your assigned classes."}
        </p>
      </div>

      <Card className="py-4">
        <CardContent className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-7 relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or Card ID..."
              className="pl-9"
            />
          </div>
          <div className="sm:col-span-5">
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by class" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  All Assigned Classes ({assignedClasses.length})
                </SelectItem>
                {assignedClasses.map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Students ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
              No students found in your assigned classes.
            </div>
          ) : (
            <>
              {/* Mobile Stacked Cards */}
              <div className="space-y-3 md:hidden">
                {filtered.map((stu) => (
                  <div
                    key={stu.id}
                    className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/teacher-portal/students/${stu.studentId}`}
                          className="block truncate font-semibold text-foreground hover:text-primary"
                        >
                          {stu.firstName} {stu.lastName}
                        </Link>
                        <p className="font-mono text-xs text-muted-foreground">
                          {stu.studentId} · {stu.class}
                          {stu.studentType ? ` (${formatStream(stu.studentType)})` : ""}
                        </p>
                      </div>
                      {stu.hasActiveResult ? (
                        <Badge variant="success" className="shrink-0 gap-1">
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          {stu.activeAverage !== null
                            ? formatScore(stu.activeAverage, "%")
                            : "Compiled"}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="shrink-0 gap-1 text-muted-foreground"
                        >
                          <Clock className="size-3" aria-hidden="true" />
                          Pending
                        </Badge>
                      )}
                    </div>
                    <div className="flex justify-end gap-2 border-t border-border/60 pt-2">
                      <Button asChild size="sm" variant="outline" className="gap-1">
                        <Link
                          href={`/teacher-portal/results/upload?studentId=${encodeURIComponent(stu.studentId)}`}
                        >
                          <Upload className="size-3.5" aria-hidden="true" />
                          Scores
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="ghost" className="gap-1">
                        <Link href={`/teacher-portal/students/${stu.studentId}`}>
                          <Eye className="size-3.5" aria-hidden="true" />
                          Profile
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block">
                <Table ariaLabel="Teacher assigned students">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Active Term Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((stu) => (
                      <TableRow key={stu.id}>
                        <TableCell>
                          <Link
                            href={`/teacher-portal/students/${stu.studentId}`}
                            className="font-semibold text-foreground hover:text-primary transition-colors block"
                          >
                            {stu.firstName} {stu.lastName}
                          </Link>
                          <span className="text-xs font-mono text-muted-foreground">
                            {stu.studentId}
                          </span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant="secondary">{stu.class}</Badge>
                          {stu.studentType && (
                            <Badge variant="outline" className="ml-1.5 text-[11px]">
                              {formatStream(stu.studentType)}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {stu.hasActiveResult ? (
                            <Badge variant="success" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Compiled
                              {stu.activeAverage !== null
                                ? ` (${formatScore(stu.activeAverage, "%")})`
                                : ""}
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="gap-1 text-muted-foreground"
                            >
                              <Clock className="h-3 w-3" />
                              Pending
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button asChild size="sm" variant="outline" className="gap-1">
                              <Link
                                href={`/teacher-portal/results/upload?studentId=${encodeURIComponent(stu.studentId)}`}
                              >
                                <Upload className="h-3.5 w-3.5" />
                                Scores
                              </Link>
                            </Button>
                            <Button asChild size="sm" variant="ghost" className="gap-1">
                              <Link
                                href={`/teacher-portal/students/${stu.studentId}`}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
