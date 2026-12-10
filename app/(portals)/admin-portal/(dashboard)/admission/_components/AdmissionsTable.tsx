"use client";

import { Eye, Trash2 } from "lucide-react";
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

const statusConfig: Record<string, { label: string; color: "default" | "secondary" | "success" | "warning" | "destructive" }> = {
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

interface Application {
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
  applications: Application[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onView: (id: string) => void;
  onDelete: (id: string) => void; // single delete callback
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
      <div className="rounded-2xl border border-border bg-card p-12 text-center">
        <p className="text-sm text-muted-foreground">No applications found.</p>
      </div>
    );
  }

  const allSelected = selectedIds.length === applications.length && applications.length > 0;

  const toggleAll = () => {
    onSelectionChange(allSelected ? [] : applications.map((app) => app.id));
  };

  const toggleOne = (id: string) => {
    onSelectionChange(
      selectedIds.includes(id) ? selectedIds.filter((s) => s !== id) : [...selectedIds, id]
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <Table ariaLabel="Admission applications" className="min-w-[640px]">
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
            <TableHead>Name</TableHead>
            <TableHead className="hidden sm:table-cell">Gender</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden md:table-cell">Email</TableHead>
            <TableHead className="pr-5 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {applications.map((app) => {
            const status = statusConfig[app.status] || statusConfig.DRAFT;
            const fullName = `${app.surname} ${app.firstName}`;
            return (
              <TableRow key={app.id} data-state={selectedIds.includes(app.id) ? "selected" : undefined}>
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
                <TableCell className="max-w-[14rem] truncate font-semibold text-foreground">
                  {fullName}
                </TableCell>
                <TableCell className="hidden capitalize text-muted-foreground sm:table-cell">
                  {app.gender}
                </TableCell>
                <TableCell className="text-muted-foreground">{app.applyingClass}</TableCell>
                <TableCell>
                  <Badge variant={status.color}>{status.label}</Badge>
                </TableCell>
                <TableCell className="hidden max-w-[16rem] truncate text-xs text-muted-foreground md:table-cell">
                  {app.email}
                </TableCell>
                <TableCell className="pr-5 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onView(app.id)}
                      aria-label={`View application for ${fullName}`}
                      className="size-8 text-primary hover:bg-primary/10 hover:text-primary"
                    >
                      <Eye />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete application for ${fullName}`}
                          className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this application?</AlertDialogTitle>
                          <AlertDialogDescription>
                            The application for {fullName} ({app.registrationNumber}) will be
                            permanently deleted. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => onDelete(app.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
