"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Archive,
  RotateCcw,
  Search,
  Loader2,
  Users,
  FileCheck2,
} from "lucide-react";
import { toast } from "sonner";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SSS1_STREAM, formatSubjectScope } from "@/lib/subjects";

export interface SubjectRecord {
  id: string;
  name: string;
  level: string;
  stream: string | null;
  isActive: boolean;
  _count: {
    results: number;
    teacherAssignments: number;
  };
}

type GroupChoice = "JSS" | "SSS1" | "SSS23";
type Sss23Stream = "ALL" | "SCIENCE" | "ART" | "COMMERCIAL";
type FilterBucket =
  | "ALL_GROUPS"
  | "JSS"
  | "SSS1"
  | "SSS_ALL"
  | "SSS_SCIENCE"
  | "SSS_ART"
  | "SSS_COMMERCIAL";

function getBucket(s: SubjectRecord): FilterBucket {
  if (s.level === "JSS") return "JSS";
  if (s.stream === SSS1_STREAM) return "SSS1";
  if (s.stream === "SCIENCE") return "SSS_SCIENCE";
  if (s.stream === "ART") return "SSS_ART";
  if (s.stream === "COMMERCIAL") return "SSS_COMMERCIAL";
  return "SSS_ALL";
}

function toGroupAndStream(s: SubjectRecord): {
  group: GroupChoice;
  sss23Stream: Sss23Stream;
} {
  if (s.level === "JSS") {
    return { group: "JSS", sss23Stream: "ALL" };
  }
  if (s.stream === SSS1_STREAM) {
    return { group: "SSS1", sss23Stream: "ALL" };
  }
  const stream =
    s.stream === "SCIENCE" ||
    s.stream === "ART" ||
    s.stream === "COMMERCIAL" ||
    s.stream === "ALL"
      ? s.stream
      : "ALL";
  return { group: "SSS23", sss23Stream: stream };
}

export default function ManageSubjectsClient({
  initialSubjects,
}: {
  initialSubjects: SubjectRecord[];
}) {
  const router = useRouter();
  const [subjects, setSubjects] = useState<SubjectRecord[]>(initialSubjects);
  const [search, setSearch] = useState("");
  const [bucketFilter, setBucketFilter] = useState<FilterBucket>("ALL_GROUPS");
  const [showArchived, setShowArchived] = useState(false);

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubjectRecord | null>(null);
  const [name, setName] = useState("");
  const [group, setGroup] = useState<GroupChoice>("JSS");
  const [sss23Stream, setSss23Stream] = useState<Sss23Stream>("ALL");
  const [saving, setSaving] = useState(false);

  // Remove / Archive modal state
  const [removeTarget, setRemoveTarget] = useState<SubjectRecord | null>(null);
  const [removing, setRemoving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useEffect(() => {
    setSubjects(initialSubjects);
  }, [initialSubjects]);

  const fetchSubjects = async () => {
    try {
      const res = await fetch(
        "/api/subjects?portalRole=ADMIN&includeInactive=true&withCounts=true",
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setSubjects(data.subjects || []);
      }
    } catch {
      // ignore network blip; router.refresh() will reconcile
    }
  };

  const stats = useMemo(() => {
    let active = 0;
    let jss = 0;
    let sss1 = 0;
    let sss23 = 0;
    let archived = 0;
    for (const s of subjects) {
      if (!s.isActive) {
        archived++;
        continue;
      }
      active++;
      if (s.level === "JSS") jss++;
      else if (s.stream === SSS1_STREAM) sss1++;
      else sss23++;
    }
    return { active, jss, sss1, sss23, archived };
  }, [subjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter((s) => {
      if (!showArchived && !s.isActive) return false;
      if (bucketFilter !== "ALL_GROUPS" && getBucket(s) !== bucketFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        formatSubjectScope(s.level, s.stream).toLowerCase().includes(q)
      );
    });
  }, [subjects, search, bucketFilter, showArchived]);

  const openAddModal = () => {
    setEditing(null);
    setName("");
    setGroup("JSS");
    setSss23Stream("ALL");
    setModalOpen(true);
  };

  const openEditModal = (s: SubjectRecord) => {
    setEditing(s);
    setName(s.name);
    const mapped = toGroupAndStream(s);
    setGroup(mapped.group);
    setSss23Stream(mapped.sss23Stream);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error("Enter a subject name (at least 2 characters).");
      return;
    }

    const payloadLevel: "JSS" | "SSS" = group === "JSS" ? "JSS" : "SSS";
    const payloadStream: string | null =
      group === "JSS" ? null : group === "SSS1" ? SSS1_STREAM : sss23Stream;

    setSaving(true);
    try {
      const res = await fetch("/api/subjects", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editing
            ? {
                subjectId: editing.id,
                name: trimmed,
                level: payloadLevel,
                stream: payloadStream,
              }
            : {
                name: trimmed,
                level: payloadLevel,
                stream: payloadStream,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save subject");
        return;
      }

      toast.success(
        data.message ||
          (editing ? `Updated "${trimmed}"` : `Added "${trimmed}"`)
      );
      setModalOpen(false);
      await fetchSubjects();
      router.refresh();
    } catch {
      toast.error("Network error while saving subject");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      const res = await fetch("/api/subjects", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: removeTarget.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not remove subject");
        return;
      }
      toast.success(data.message || "Subject updated");
      setRemoveTarget(null);
      await fetchSubjects();
      router.refresh();
    } catch {
      toast.error("Network error while removing subject");
    } finally {
      setRemoving(false);
    }
  };

  const handleRestore = async (subject: SubjectRecord) => {
    setRestoringId(subject.id);
    try {
      const res = await fetch("/api/subjects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: subject.id, isActive: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not restore subject");
        return;
      }
      toast.success(data.message || `Restored "${subject.name}"`);
      await fetchSubjects();
      router.refresh();
    } catch {
      toast.error("Network error while restoring subject");
    } finally {
      setRestoringId(null);
    }
  };

  const editingHasResults = Boolean(editing && editing._count.results > 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Manage Subjects
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Add, rename, or remove subjects across JSS 1–3, SSS 1, and SSS 2–3
            streams. Changes update teacher assignments and result entry sheets
            immediately.
          </p>
        </div>
        <Button onClick={openAddModal} className="gap-1.5 self-start sm:self-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Subject
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="py-4">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Active Subjects
              </p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                {stats.active}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>
        <Card className="py-4">
          <CardContent>
            <p className="text-xs font-medium uppercase text-muted-foreground">
              JSS 1–3
            </p>
            <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {stats.jss}
            </p>
          </CardContent>
        </Card>
        <Card className="py-4">
          <CardContent>
            <p className="text-xs font-medium uppercase text-muted-foreground">
              SSS 1 / SSS 2–3
            </p>
            <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {stats.sss1}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {stats.sss23}
              </span>
            </p>
          </CardContent>
        </Card>
        <Card className="py-4">
          <CardContent>
            <p className="text-xs font-medium uppercase text-muted-foreground">
              Archived
            </p>
            <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {stats.archived}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Directory Card */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base sm:text-lg">
                Subject Catalogue
              </CardTitle>
              <CardDescription>
                Showing {filtered.length} of {subjects.length} subject
                {subjects.length === 1 ? "" : "s"}
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="show-archived"
                checked={showArchived}
                onCheckedChange={(v) => setShowArchived(Boolean(v))}
              />
              <Label
                htmlFor="show-archived"
                className="text-xs sm:text-sm text-muted-foreground cursor-pointer"
              >
                Show archived ({stats.archived})
              </Label>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subjects by name or class group..."
                className="pl-9"
              />
            </div>

            <Select
              value={bucketFilter}
              onValueChange={(v) => setBucketFilter(v as FilterBucket)}
            >
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="Filter by class group" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL_GROUPS">All Class Groups</SelectItem>
                <SelectItem value="JSS">JSS 1–3</SelectItem>
                <SelectItem value="SSS1">SSS 1</SelectItem>
                <SelectItem value="SSS_ALL">SSS 2–3 · Shared</SelectItem>
                <SelectItem value="SSS_SCIENCE">SSS 2–3 · Science</SelectItem>
                <SelectItem value="SSS_ART">SSS 2–3 · Art</SelectItem>
                <SelectItem value="SSS_COMMERCIAL">
                  SSS 2–3 · Commercial
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-12 text-center space-y-2">
              <BookOpen
                className="mx-auto h-8 w-8 text-muted-foreground/60"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                No subjects match your current filter.
              </p>
              <p className="text-xs text-muted-foreground">
                Try clearing your search or add a new subject for this class
                group.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop / Tablet Table */}
              <div
                className="hidden md:block overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="School subjects table"
              >
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject Name</TableHead>
                      <TableHead>Class Group / Stream</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Teachers</TableHead>
                      <TableHead className="text-right">Results</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((s) => (
                      <TableRow
                        key={s.id}
                        className={!s.isActive ? "opacity-65" : undefined}
                      >
                        <TableCell className="font-medium text-foreground">
                          {s.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {formatSubjectScope(s.level, s.stream)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {s.isActive ? (
                            <Badge variant="success">Active</Badge>
                          ) : (
                            <Badge variant="outline">Archived</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {s._count.teacherAssignments}
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {s._count.results}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            {s.isActive ? (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditModal(s)}
                                  aria-label={`Edit ${s.name}`}
                                >
                                  <Pencil className="h-4 w-4" aria-hidden="true" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => setRemoveTarget(s)}
                                  aria-label={`Remove ${s.name}`}
                                >
                                  {s._count.results > 0 ? (
                                    <Archive className="h-4 w-4" aria-hidden="true" />
                                  ) : (
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  )}
                                </Button>
                              </>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={restoringId === s.id}
                                onClick={() => handleRestore(s)}
                                className="gap-1.5"
                              >
                                {restoringId === s.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                Restore
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card List */}
              <div className="space-y-3 md:hidden">
                {filtered.map((s) => (
                  <div
                    key={s.id}
                    className={`rounded-xl border border-border bg-card p-4 space-y-3 ${
                      !s.isActive ? "opacity-70" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground break-words">
                          {s.name}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary">
                            {formatSubjectScope(s.level, s.stream)}
                          </Badge>
                          {s.isActive ? (
                            <Badge variant="success">Active</Badge>
                          ) : (
                            <Badge variant="outline">Archived</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {s._count.teacherAssignments} assigned
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {s._count.results} results
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {s.isActive ? (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(s)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setRemoveTarget(s)}
                            >
                              {s._count.results > 0 ? "Archive" : "Remove"}
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={restoringId === s.id}
                            onClick={() => handleRestore(s)}
                            className="gap-1"
                          >
                            {restoringId === s.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Restore
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Subject Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Subject" : "Add New Subject"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Rename this subject or adjust its class group when no scores are recorded yet."
                : "Create a subject for JSS 1–3, SSS 1, or an SSS 2–3 department stream."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="subject-name">Subject Name</Label>
              <Input
                id="subject-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Further Mathematics, Financial Accounting"
                required
                disabled={saving}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Class Group</Label>
              <Select
                value={group}
                onValueChange={(v) => setGroup(v as GroupChoice)}
                disabled={saving || editingHasResults}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="JSS">Junior Secondary (JSS 1–3)</SelectItem>
                  <SelectItem value="SSS1">Senior Secondary 1 (SSS 1)</SelectItem>
                  <SelectItem value="SSS23">
                    Senior Secondary 2–3 (SSS 2 &amp; SSS 3)
                  </SelectItem>
                </SelectContent>
              </Select>
              {editingHasResults && (
                <p className="text-xs text-muted-foreground">
                  Class group is locked because {editing?._count.results} student
                  result(s) already reference this subject.
                </p>
              )}
            </div>

            {group === "SSS23" && (
              <div className="space-y-1.5">
                <Label>SSS 2–3 Stream</Label>
                <Select
                  value={sss23Stream}
                  onValueChange={(v) => setSss23Stream(v as Sss23Stream)}
                  disabled={saving || editingHasResults}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">
                      Shared (All SSS 2–3 Streams)
                    </SelectItem>
                    <SelectItem value="SCIENCE">Science Stream Only</SelectItem>
                    <SelectItem value="ART">Art Stream Only</SelectItem>
                    <SelectItem value="COMMERCIAL">
                      Commercial Stream Only
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Add Subject"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Remove / Archive Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open && !removing) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {removeTarget && removeTarget._count.results > 0
                ? `Archive "${removeTarget.name}"?`
                : `Permanently remove "${removeTarget?.name}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                {removeTarget && removeTarget._count.results > 0 ? (
                  <>
                    <p>
                      This subject has{" "}
                      <strong className="text-foreground">
                        {removeTarget._count.results} recorded student result(s)
                      </strong>
                      . To keep historical report cards intact, it will be{" "}
                      <strong className="text-foreground">archived</strong>{" "}
                      instead of permanently deleted.
                    </p>
                    <p>
                      It will no longer appear in teacher assignments or new
                      result uploads, and you can restore it anytime.
                    </p>
                  </>
                ) : (
                  <p>
                    This subject has no recorded student results and will be{" "}
                    <strong className="text-foreground">
                      permanently deleted
                    </strong>{" "}
                    from the catalogue.
                  </p>
                )}
                {removeTarget && removeTarget._count.teacherAssignments > 0 && (
                  <p className="rounded-lg border border-warning/30 bg-warning/10 p-2.5 text-foreground">
                    <strong>
                      {removeTarget._count.teacherAssignments} teacher
                      assignment(s)
                    </strong>{" "}
                    currently linked to this subject will also be removed.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleConfirmRemove();
              }}
              disabled={removing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {removeTarget && removeTarget._count.results > 0
                ? "Archive Subject"
                : "Remove Subject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
