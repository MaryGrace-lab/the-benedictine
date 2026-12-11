"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  Circle,
  Trash2,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import DeleteConfirmModal from "@/components/ui/DeleteConfirmModal";
import { formatTerm, TERMS } from "@/lib/constants";

interface SessionItem {
  id: string;
  year: string;
  term: string;
  isActive: boolean;
  createdAt: string;
  _count: {
    results: number;
    resultSummaries: number;
  };
}

export default function ManageSessionsClient({
  initialSessions,
}: {
  initialSessions: SessionItem[];
}) {
  const router = useRouter();
  const defaultAcademicYear = React.useMemo(() => {
    if (initialSessions.length > 0) return initialSessions[0].year;
    const nowYear = new Date().getFullYear();
    return `${nowYear}/${nowYear + 1}`;
  }, [initialSessions]);

  const [sessions, setSessions] = useState<SessionItem[]>(initialSessions);
  const [year, setYear] = useState(defaultAcademicYear);
  const [term, setTerm] = useState<string>("FIRST");
  const [isActive, setIsActive] = useState(true);
  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SessionItem | null>(null);

  useEffect(() => {
    setSessions(initialSessions);
  }, [initialSessions]);

  const fetchSessions = async () => {
    try {
      const res = await fetch("/api/sessions?withCounts=true", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
      }
    } catch {
      // ignore
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}\/\d{4}$/.test(year.trim())) {
      toast.error("Enter a valid academic year like 2025/2026");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/sessions/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: year.trim(), term, isActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create session");
        return;
      }
      toast.success(`Created ${year.trim()} (${formatTerm(term)})`);
      await fetchSessions();
      router.refresh();
    } catch {
      toast.error("Network error while creating session");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (session: SessionItem) => {
    setTogglingId(session.id);
    try {
      const res = await fetch("/api/sessions/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          isActive: !session.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update session status");
        return;
      }
      toast.success(
        !session.isActive
          ? `${session.year} (${formatTerm(session.term)}) is now the active session`
          : `${session.year} (${formatTerm(session.term)}) deactivated`
      );
      await fetchSessions();
      router.refresh();
    } catch {
      toast.error("Network error updating session");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch("/api/sessions/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: deleteTarget.id,
        confirmation: "DELETE",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to delete session");
    }
    toast.success("Academic session deleted");
    await fetchSessions();
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Academic Sessions
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Create terms and switch the active academic session across all three
          portals.
        </p>
      </div>

      {/* Create Session Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">
            Create New Academic Session
          </CardTitle>
          <CardDescription>
            Each year and term combination is unique. Setting a session active
            automatically deactivates the previous active term.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
          >
            <div className="sm:col-span-4 space-y-1.5">
              <Label htmlFor="session-year">Academic Year</Label>
              <Input
                id="session-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="e.g. 2025/2026"
                required
                disabled={creating}
              />
            </div>

            <div className="sm:col-span-3 space-y-1.5">
              <Label>Term</Label>
              <Select value={term} onValueChange={setTerm} disabled={creating}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TERMS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {formatTerm(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-3 flex items-center gap-2 h-10">
              <Checkbox
                id="session-active"
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(Boolean(checked))}
                disabled={creating}
              />
              <Label htmlFor="session-active" className="cursor-pointer">
                Set as Active Term
              </Label>
            </div>

            <div className="sm:col-span-2">
              <Button
                type="submit"
                disabled={creating}
                className="w-full gap-1.5"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CalendarPlus className="h-4 w-4" />
                )}
                Create
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Sessions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">
            All Sessions ({sessions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sessions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
              No academic sessions yet. Create one above to get started.
            </div>
          ) : (
            <Table ariaLabel="Academic sessions list">
              <TableHeader>
                <TableRow>
                  <TableHead>Academic Year</TableHead>
                  <TableHead>Term</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Compiled Students</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-semibold text-foreground">
                      {s.year}
                    </TableCell>
                    <TableCell>{formatTerm(s.term)}</TableCell>
                    <TableCell>
                      {s.isActive ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1">
                          <Circle className="h-3 w-3" />
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">
                      {s._count?.resultSummaries ?? 0} students (
                      {s._count?.results ?? 0} subject rows)
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {s.isActive ? (
                          <Badge variant="success" className="px-2.5 py-1">
                            Current Active Term
                          </Badge>
                        ) : (
                          <Button
                            variant="default"
                            size="sm"
                            disabled={togglingId === s.id}
                            onClick={() => handleToggleActive(s)}
                          >
                            {togglingId === s.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              "Set Active"
                            )}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={s.isActive}
                          title={
                            s.isActive
                              ? "Switch to another session before deleting"
                              : `Delete ${s.year} ${formatTerm(s.term)}`
                          }
                          onClick={() => setDeleteTarget(s)}
                          aria-label={`Delete ${s.year} ${s.term}`}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10 disabled:opacity-35"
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

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Academic Session"
        itemName={
          deleteTarget
            ? `${deleteTarget.year} — ${formatTerm(deleteTarget.term)}`
            : ""
        }
        warningMessage="Sessions with existing student results cannot be deleted until those results are cleared."
      />
    </div>
  );
}
