"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Pencil,
  Trash2,
  Loader2,
  Plus,
  X,
  BookOpen,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { SCHOOL_CLASSES, getClassLevel } from "@/lib/constants";
import { selectSubjectsForClass, SSS1_STREAM } from "@/lib/subjects";

interface SubjectOption {
  id: string;
  name: string;
  level: string;
  stream: string | null;
}

interface AssignmentItem {
  id?: string;
  className: string;
  subjectId: string;
  subject?: SubjectOption;
}

interface TeacherRecord {
  id: string;
  name: string;
  email: string;
  assignedClass: string | null;
  createdAt: string;
  assignments: AssignmentItem[];
}

interface Props {
  initialTeachers: TeacherRecord[];
  allSubjects: SubjectOption[];
}

export default function ManageTeachersClient({
  initialTeachers,
  allSubjects,
}: Props) {
  const router = useRouter();
  const [teachers, setTeachers] = useState<TeacherRecord[]>(initialTeachers);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherRecord | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<TeacherRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [homeroomClass, setHomeroomClass] = useState<string>("NONE");
  const [assignments, setAssignments] = useState<
    { className: string; subjectId: string; subjectName?: string }[]
  >([]);

  // Quick assignment picker state
  const [pickClass, setPickClass] = useState<string>("JSS 1");
  const [pickSubjectId, setPickSubjectId] = useState<string>("");

  // Keep synced with server refreshes
  useEffect(() => {
    setTeachers(initialTeachers);
  }, [initialTeachers]);

  const subjectMap = React.useMemo(
    () => new Map(allSubjects.map((s) => [s.id, s])),
    [allSubjects]
  );

  const availableSubjectsForPickClass = React.useMemo(() => {
    const level = getClassLevel(pickClass);
    return selectSubjectsForClass(
      allSubjects.filter((s) => s.level === level),
      pickClass
    );
  }, [allSubjects, pickClass]);

  useEffect(() => {
    if (
      availableSubjectsForPickClass.length > 0 &&
      !availableSubjectsForPickClass.some((s) => s.id === pickSubjectId)
    ) {
      setPickSubjectId(availableSubjectsForPickClass[0].id);
    }
  }, [availableSubjectsForPickClass, pickSubjectId]);

  const fetchTeachers = async () => {
    try {
      const res = await fetch("/api/teachers", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTeachers(data.teachers || []);
      }
    } catch {
      // ignore
    }
  };

  const openCreateModal = () => {
    setEditingTeacher(null);
    setName("");
    setEmail("");
    setPassword("");
    setHomeroomClass("NONE");
    setAssignments([]);
    setModalOpen(true);
  };

  const openEditModal = (t: TeacherRecord) => {
    setEditingTeacher(t);
    setName(t.name);
    setEmail(t.email);
    setPassword("");
    setHomeroomClass(t.assignedClass || "NONE");
    setAssignments(
      t.assignments.map((a) => ({
        className: a.className,
        subjectId: a.subjectId,
        subjectName: a.subject?.name,
      }))
    );
    setModalOpen(true);
  };

  const addAssignment = () => {
    if (!pickClass || !pickSubjectId) return;
    const exists = assignments.some(
      (a) => a.className === pickClass && a.subjectId === pickSubjectId
    );
    if (exists) {
      toast.info("That class & subject is already assigned.");
      return;
    }
    setAssignments((prev) => [
      ...prev,
      { className: pickClass, subjectId: pickSubjectId },
    ]);
  };

  const assignAllSubjectsInClass = () => {
    const level = getClassLevel(pickClass);
    const matching = selectSubjectsForClass(
      allSubjects.filter((s) => s.level === level),
      pickClass
    );
    setAssignments((prev) => {
      const next = [...prev];
      for (const s of matching) {
        if (!next.some((a) => a.className === pickClass && a.subjectId === s.id)) {
          next.push({ className: pickClass, subjectId: s.id });
        }
      }
      return next;
    });
  };

  const removeAssignment = (className: string, subjectId: string) => {
    setAssignments((prev) =>
      prev.filter(
        (a) => !(a.className === className && a.subjectId === subjectId)
      )
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required.");
      return;
    }
    if (!editingTeacher && !password.trim()) {
      toast.error("Password is required for a new teacher.");
      return;
    }
    const resolvedHomeroom = homeroomClass === "NONE" ? null : homeroomClass;
    if (!resolvedHomeroom && assignments.length === 0) {
      toast.error(
        "Assign at least a Homeroom Class or one Class & Subject pair."
      );
      return;
    }

    setSaving(true);
    try {
      const endpoint = editingTeacher
        ? "/api/teachers/edit"
        : "/api/teachers/create";
      const method = editingTeacher ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingTeacher ? { teacherId: editingTeacher.id } : {}),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          ...(password.trim() ? { password: password.trim() } : {}),
          assignedClass: resolvedHomeroom,
          assignments: assignments.map((a) => ({
            className: a.className,
            subjectId: a.subjectId,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save teacher");
        return;
      }

      toast.success(
        editingTeacher
          ? "Teacher account and assignments updated"
          : "Teacher account created"
      );
      setModalOpen(false);
      await fetchTeachers();
      router.refresh();
    } catch {
      toast.error("Network error while saving teacher");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/teachers/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teacherId: deleteTarget.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to delete teacher");
        return;
      }
      toast.success(`Removed teacher ${deleteTarget.name}`);
      setDeleteTarget(null);
      await fetchTeachers();
      router.refresh();
    } catch {
      toast.error("Network error while deleting teacher");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Manage Teachers
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Assign teachers to specific classes and subjects, plus optional Form
            / Homeroom Class Teacher permissions.
          </p>
        </div>
        <Button onClick={openCreateModal} className="gap-2 w-full sm:w-auto">
          <UserPlus className="h-4 w-4" />
          Add Teacher
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">
            Faculty Directory ({teachers.length})
          </CardTitle>
          <CardDescription>
            Teachers can only upload and edit results for their assigned classes
            and subjects.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {teachers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
              No teacher accounts created yet. Click &ldquo;Add Teacher&rdquo;
              to onboard faculty.
            </div>
          ) : (
            <Table ariaLabel="Teachers directory">
              <TableHeader>
                <TableRow>
                  <TableHead>Teacher</TableHead>
                  <TableHead>Form / Homeroom Class</TableHead>
                  <TableHead>Assigned Classes &amp; Subjects</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teachers.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <p className="font-semibold text-foreground">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.email}</p>
                    </TableCell>
                    <TableCell>
                      {t.assignedClass ? (
                        <Badge variant="success" className="gap-1">
                          <ShieldCheck className="h-3 w-3" />
                          {t.assignedClass} Form Teacher
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Subject Teacher Only
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {t.assignments.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          {t.assignedClass
                            ? `All subjects in ${t.assignedClass} (Homeroom default)`
                            : "No subjects assigned"}
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-w-md">
                          {t.assignments.slice(0, 6).map((a) => (
                            <Badge
                              key={`${a.className}-${a.subjectId}`}
                              variant="secondary"
                              className="text-[11px]"
                            >
                              {a.className}:{" "}
                              {a.subject?.name ||
                                subjectMap.get(a.subjectId)?.name ||
                                "Subject"}
                            </Badge>
                          ))}
                          {t.assignments.length > 6 && (
                            <Badge variant="outline" className="text-[11px]">
                              +{t.assignments.length - 6} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(t)}
                          className="gap-1"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(t)}
                          aria-label={`Delete ${t.name}`}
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

      {/* ── Create / Edit Teacher Dialog ── */}
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => !open && !saving && setModalOpen(false)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingTeacher ? "Edit Teacher & Assignments" : "Add New Teacher"}
            </DialogTitle>
            <DialogDescription>
              Configure login credentials, optional Form Teacher class, and
              specific class-subject permissions.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="teacher-name">Full Name</Label>
                <Input
                  id="teacher-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Mr. David Okafor"
                  required
                  disabled={saving}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="teacher-email">Email Address</Label>
                <Input
                  id="teacher-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  required
                  disabled={saving}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="teacher-password">
                  {editingTeacher
                    ? "New Password (leave blank to keep)"
                    : "Password (min 8 chars, upper, lower & number)"}
                </Label>
                <Input
                  id="teacher-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingTeacher ? "Optional" : "Strong password"}
                  required={!editingTeacher}
                  disabled={saving}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Form / Homeroom Class (Optional)</Label>
                <Select
                  value={homeroomClass}
                  onValueChange={setHomeroomClass}
                  disabled={saving}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None (Subject Teacher Only)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">
                      None (Subject Teacher Only)
                    </SelectItem>
                    {SCHOOL_CLASSES.map((cls) => (
                      <SelectItem key={cls} value={cls}>
                        {cls} (Can edit Attendance, Behaviour &amp; Comment)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Class & Subject Assignment Builder */}
            <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <h4 className="text-sm font-semibold text-foreground">
                    Assigned Classes &amp; Subjects
                  </h4>
                </div>
                <span className="text-xs text-muted-foreground">
                  {assignments.length} assigned
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-4">
                  <Select value={pickClass} onValueChange={setPickClass}>
                    <SelectTrigger>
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
                </div>
                <div className="sm:col-span-5">
                  <Select
                    value={pickSubjectId}
                    onValueChange={setPickSubjectId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSubjectsForPickClass.map((subj) => (
                        <SelectItem key={subj.id} value={subj.id}>
                          {subj.name}
                          {subj.stream &&
                          subj.stream !== "ALL" &&
                          subj.stream !== SSS1_STREAM
                            ? ` (${subj.stream})`
                            : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-3 flex gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={addAssignment}
                    className="flex-1 gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">
                  Restricts this teacher&apos;s result upload strictly to the
                  selected class + subject pairs.
                </span>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    onClick={assignAllSubjectsInClass}
                    className="h-auto p-0 text-xs"
                  >
                    + Add all {pickClass} subjects ({availableSubjectsForPickClass.length})
                  </Button>
                  {assignments.some((a) => a.className === pickClass) && (
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() =>
                        setAssignments((prev) =>
                          prev.filter((a) => a.className !== pickClass)
                        )
                      }
                      className="h-auto p-0 text-xs text-destructive"
                    >
                      Clear {pickClass}
                    </Button>
                  )}
                </div>
              </div>

              {homeroomClass !== "NONE" &&
                assignments.length > 0 &&
                !assignments.some((a) => a.className === homeroomClass) && (
                  <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span>
                      <strong>Note:</strong> Because explicit subject assignments
                      are set in other classes, this Form Teacher will only edit
                      Attendance, Behaviour &amp; Comments for{" "}
                      <strong>{homeroomClass}</strong> unless you also add{" "}
                      {homeroomClass} subjects here.
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="shrink-0 h-7 text-xs"
                      onClick={() => {
                        const level = getClassLevel(homeroomClass);
                        const matching = selectSubjectsForClass(
                          allSubjects.filter((s) => s.level === level),
                          homeroomClass
                        );
                        setAssignments((prev) => {
                          const next = [...prev];
                          for (const s of matching) {
                            if (
                              !next.some(
                                (a) =>
                                  a.className === homeroomClass &&
                                  a.subjectId === s.id
                              )
                            ) {
                              next.push({
                                className: homeroomClass,
                                subjectId: s.id,
                                subjectName: s.name,
                              });
                            }
                          }
                          return next;
                        });
                      }}
                    >
                      + Assign all {homeroomClass} subjects
                    </Button>
                  </div>
                )}

              {homeroomClass !== "NONE" && assignments.length === 0 && (
                <p className="text-xs text-muted-foreground rounded-lg border border-border bg-card px-3 py-2">
                  With no specific subjects listed below, this Form Teacher can
                  record all active subjects in <strong>{homeroomClass}</strong>{" "}
                  plus Attendance, Behaviour &amp; Class Comment.
                </p>
              )}

              {assignments.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border max-h-40 overflow-y-auto">
                  {assignments.map((a) => {
                    const subj = subjectMap.get(a.subjectId);
                    return (
                      <Badge
                        key={`${a.className}-${a.subjectId}`}
                        variant="outline"
                        className="gap-1.5 py-1 pl-2.5 pr-1.5 bg-card"
                      >
                        <span>
                          <strong>{a.className}</strong> ·{" "}
                          {subj?.name || a.subjectName || "Archived Subject"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            removeAssignment(a.className, a.subjectId)
                          }
                          aria-label="Remove assignment"
                          className="rounded-full p-0.5 hover:bg-destructive/15 hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-1.5">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingTeacher ? "Save Changes" : "Create Teacher"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation AlertDialog ── */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && !deleting && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Teacher Account?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <strong className="text-foreground">{deleteTarget?.name}</strong>{" "}
              ({deleteTarget?.email})? They will immediately lose portal access.
              Previously uploaded student results will be preserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Teacher"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
