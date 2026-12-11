"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  AdmissionStats,
  AdmissionFilters,
  AdmissionsTable,
  AdmissionDetailModal,
} from "./index";
import type { AdmissionApplicationRow } from "./AdmissionsTable";
import { AdmissionsTableSkeleton } from "@/components/portals/skeletons";
import { Button } from "@/components/ui/button";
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

interface AdmissionStatsData {
  total: number;
  admitted: number;
  pending: number;
  rejected: number;
}

interface AdmissionClientProps {
  initialApplications: AdmissionApplicationRow[];
  initialPagination: { total: number; totalPages: number };
  initialStats: AdmissionStatsData;
}

export function AdmissionClient({
  initialApplications,
  initialPagination,
  initialStats,
}: AdmissionClientProps) {
  const router = useRouter();
  const [applications, setApplications] =
    useState<AdmissionApplicationRow[]>(initialApplications);
  const [pagination, setPagination] = useState(initialPagination);
  const [stats, setStats] = useState<AdmissionStatsData>(initialStats);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const isInitialRender = useRef(true);

  // Sync SSR props on router.refresh() — preserve filtered/paginated client view!
  useEffect(() => {
    setStats(initialStats);
    const isDefaultUnfilteredPage1 =
      page === 1 &&
      status === "ALL" &&
      classFilter === "ALL" &&
      debouncedSearch === "";
    if (isDefaultUnfilteredPage1) {
      setApplications(initialApplications);
      setPagination(initialPagination);
    }
  }, [
    initialApplications,
    initialPagination,
    initialStats,
    page,
    status,
    classFilter,
    debouncedSearch,
  ]);

  // Clear cross-page selections whenever filter/page changes
  useEffect(() => {
    setSelectedIds([]);
  }, [page, status, classFilter, debouncedSearch]);

  // Debounce search input cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        status,
        class: classFilter,
        search: debouncedSearch,
      });
      const res = await fetch(`/api/admission/applications?${params}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load applications");
      const data = await res.json();
      setApplications(data.applications ?? []);
      if (data.pagination) setPagination(data.pagination);
      if (data.stats) setStats(data.stats);
    } catch {
      toast.error("Could not refresh applications. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, status, classFilter, debouncedSearch]);

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return;
    }
    fetchApplications();
  }, [fetchApplications]);

  const handleStatusChangeFilter = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  const handleClassChangeFilter = (value: string) => {
    setClassFilter(value);
    setPage(1);
  };

  const handleSingleDelete = async (id: string) => {
    try {
      const res = await fetch("/api/admission/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [id] }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Application deleted");
        setSelectedIds((prev) => prev.filter((item) => item !== id));
        await fetchApplications();
        router.refresh();
      } else {
        toast.error(data.error || "Delete failed");
      }
    } catch {
      toast.error("Network error while deleting");
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;

    try {
      const res = await fetch("/api/admission/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Selected applications deleted");
        setSelectedIds([]);
        await fetchApplications();
        router.refresh();
      } else {
        toast.error(data.error || "Delete failed");
      }
    } catch {
      toast.error("Network error while deleting");
    }
  };

  const handleApplicationUpdate = async (
    id: string,
    newStatus: string | undefined,
    notes: string
  ) => {
    try {
      const res = await fetch(`/api/admission/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(newStatus ? { status: newStatus } : {}),
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update application");
        return;
      }
      toast.success("Application updated");
      setSelectedId(null);
      await fetchApplications();
      router.refresh();
    } catch {
      toast.error("Network error while updating application");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Admission Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review incoming applications, inspect documents, and update
            admission decisions.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchApplications}
          disabled={loading}
          className="w-fit gap-1.5"
        >
          <RefreshCw
            className={`size-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {/* Global DB Stats */}
      <AdmissionStats
        total={stats.total}
        admitted={stats.admitted}
        pending={stats.pending}
        rejected={stats.rejected}
      />

      {/* Filters */}
      <AdmissionFilters
        search={search}
        status={status}
        classFilter={classFilter}
        onSearchChange={setSearch}
        onStatusChange={handleStatusChangeFilter}
        onClassChange={handleClassChangeFilter}
      />

      {/* Bulk Delete Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3">
          <span className="text-sm font-medium text-destructive">
            {selectedIds.length} application
            {selectedIds.length === 1 ? "" : "s"} selected
          </span>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm" className="gap-1.5">
                <Trash2 className="size-4" aria-hidden="true" />
                Delete Selected
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Delete {selectedIds.length} application
                  {selectedIds.length === 1 ? "" : "s"}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  The selected applications will be permanently deleted. This
                  cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleBulkDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      {/* Table / Shape-matched Skeleton */}
      {loading ? (
        <AdmissionsTableSkeleton />
      ) : (
        <AdmissionsTable
          applications={applications}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onView={setSelectedId}
          onDelete={handleSingleDelete}
        />
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <nav
          aria-label="Applications pagination"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(
            (p) => (
              <Button
                key={p}
                size="sm"
                variant={p === page ? "default" : "outline"}
                aria-current={p === page ? "page" : undefined}
                onClick={() => setPage(p)}
                className="min-w-9"
              >
                {p}
              </Button>
            )
          )}
        </nav>
      )}

      {/* Detail Modal */}
      {selectedId && (
        <AdmissionDetailModal
          applicationId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdate={handleApplicationUpdate}
        />
      )}
    </div>
  );
}
