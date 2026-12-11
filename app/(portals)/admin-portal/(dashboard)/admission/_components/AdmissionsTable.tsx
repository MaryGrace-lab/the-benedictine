"use client";

import { Eye, Trash2, Mail, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

export const ADMISSION_STATUS_CONFIG: Record<
  string,
  {
    label: string;
    color: "default" | "secondary" | "success" | "warning" | "destructive";
  }
> = {
  DRAFT: { label: "Draft", color: "secondary" },
  SUBMITTED: { label: "Submitted", color: "default" },
  UNDER_REVIEW: { label: "Under Review", color: "warning" },
  AWAITING_TEST: { label: "Awaiting Test", color: "warning" },
  TEST_SCHEDULED: { label: "Test Scheduled", color: "default" },
  TEST_COMPLETED: { label: "Test Completed", color: "success" },
  INTERVIEW_SCHEDULED: { label: "Interview", color: "default" },
  ACCEPTED: { label: "Accepted", color: "success" },
  REJECTED: { label: "Rejected", color: "destructive" },
  ADMITTED: { label: "Admitted", color: "success" },
};

const CLASS_LABEL_MAP: Record<string, string> = {
  "pre-nursery-1": "Pre-Nursery 1",
  "pre-nursery-2": "Pre-Nursery 2",
  "nursery-1": "Nursery 1",
  "nursery-2": "Nursery 2",
  "nursery-3": "Nursery 3",
  "primary-1": "Primary 1",
  "primary-2": "Primary 2",
  "primary-3": "Primary 3",
  "primary-4": "Primary 4",
  "primary-5": "Primary 5",
  "primary-6": "Primary 6",
  jss1: "JSS 1",
  jss2: "JSS 2",
  jss3: "JSS 3",
  sss1: "SSS 1",
  sss2: "SSS 2",
  sss3: "SSS 3",
};

export function formatAdmissionClass(slug: string): string {
  const key = slug.trim().toLowerCase();
  if (CLASS_LABEL_MAP[key]) return CLASS_LABEL_MAP[key];
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export interface AdmissionApplicationRow {
  id: string;
  registrationNumber: string;
  surname: string;
  firstName: string;
  gender: string;
  applyingClass: string;
  status: string;
  email: string;
  phoneNumber: string;
  submittedAt: string | null;
}

interface AdmissionsTableProps {
  applications: AdmissionApplicationRow[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onView: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function AdmissionsTable({
  applications,
  selectedIds,
  onSelectionChange,
  onView,
  onDelete,
}: AdmissionsTableProps) {
  if (applications.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
        <p className="text-sm font-medium text-foreground">
          No applications match your filters.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Try clearing the search query or selecting a different status or class.
        </p>
      </div>
    );
  }

  const allSelected =
    applications.length > 0 &&
    applications.every((app) => selectedIds.includes(app.id));

  const toggleAll = () => {
    onSelectionChange(allSelected ? [] : applications.map((app) => app.id));
  };

  const toggleOne = (id: string) => {
    onSelectionChange(
      selectedIds.includes(id)
        ? selectedIds.filter((s) => s !== id)
        : [...selectedIds, id]
    );
  };

  return (
    <>
      {/* Mobile Stacked Card View */}
      <div className="space-y-3 md:hidden">
        {applications.map((app) => {
          const status =
            ADMISSION_STATUS_CONFIG[app.status] || ADMISSION_STATUS_CONFIG.DRAFT;
          const fullName = `${app.surname} ${app.firstName}`;
          const checked = selectedIds.includes(app.id);
          return (
            <div
              key={app.id}
              className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => toggleOne(app.id)}
                    aria-label={`Select application for ${fullName}`}
                    className="mt-0.5"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {fullName}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {app.registrationNumber}
                    </p>
                  </div>
                </div>
                <Badge variant={status.color} className="shrink-0">
                  {status.label}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="size-3.5 text-primary" aria-hidden="true" />
                  {formatAdmissionClass(app.applyingClass)}
                </span>
                <span className="inline-flex items-center gap-1 truncate max-w-full">
                  <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{app.email}</span>
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border pt-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onView(app.id)}
                  className="gap-1.5"
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  Review
                </Button>
                <DeleteApplicationButton
                  fullName={fullName}
                  regNo={app.registrationNumber}
                  onConfirm={() => onDelete(app.id)}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Data Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-xs md:block">
        <Table ariaLabel="Admission applications" className="min-w-[680px]">
          <TableHeader className="bg-muted/60">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pl-5">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={toggleAll}
                  aria-label="Select all applications"
                />
              </TableHead>
              <TableHead>Reg Number</TableHead>
              <TableHead>Applicant</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Email</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {applications.map((app) => {
              const status =
                ADMISSION_STATUS_CONFIG[app.status] ||
                ADMISSION_STATUS_CONFIG.DRAFT;
              const fullName = `${app.surname} ${app.firstName}`;
              return (
                <TableRow
                  key={app.id}
                  data-state={
                    selectedIds.includes(app.id) ? "selected" : undefined
                  }
                >
                  <TableCell className="pl-5">
                    <Checkbox
                      checked={selectedIds.includes(app.id)}
                      onCheckedChange={() => toggleOne(app.id)}
                      aria-label={`Select application for ${fullName}`}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {app.registrationNumber}
                  </TableCell>
                  <TableCell>
                    <p className="max-w-[14rem] truncate font-semibold text-foreground">
                      {fullName}
                    </p>
                    <p className="text-xs capitalize text-muted-foreground">
                      {app.gender}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {formatAdmissionClass(app.applyingClass)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={status.color}>{status.label}</Badge>
                  </TableCell>
                  <TableCell className="hidden max-w-[16rem] truncate text-xs text-muted-foreground lg:table-cell">
                    {app.email}
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onView(app.id)}
                        className="gap-1.5 text-primary hover:bg-primary/10 hover:text-primary"
                      >
                        <Eye className="size-4" aria-hidden="true" />
                        Review
                      </Button>
                      <DeleteApplicationButton
                        fullName={fullName}
                        regNo={app.registrationNumber}
                        onConfirm={() => onDelete(app.id)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

function DeleteApplicationButton({
  fullName,
  regNo,
  onConfirm,
}: {
  fullName: string;
  regNo: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete application for ${fullName}`}
          className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this application?</AlertDialogTitle>
          <AlertDialogDescription>
            The application for {fullName} ({regNo}) will be permanently
            deleted. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
