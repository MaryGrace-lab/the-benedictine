"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { AdmissionStats, AdmissionFilters, AdmissionsTable, AdmissionDetailModal } from "./index";
import { Loader2, Trash2 } from "lucide-react";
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
import toast from "react-hot-toast";

export function AdmissionClient() {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleSingleDelete = async (id: string) => {
    try {
      const res = await fetch("/api/admission/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [id] }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message);
        fetchApplications();
      } else {
        toast.error(data.error || "Delete failed");
      }
    } catch {
      toast.error("Network error");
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
        toast.success(data.message);
        setSelectedIds([]);
        fetchApplications();
      } else {
        toast.error(data.error || "Delete failed");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        status,
        class: classFilter,
        search,
      });
      const res = await fetch(`/api/admission/applications?${params}`);
      const data = await res.json();
      setApplications(data.applications);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Failed to fetch", error);
    } finally {
      setLoading(false);
    }
  }, [page, status, classFilter, search]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/admission/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      setSelectedId(null);
      fetchApplications();
    } catch (error) {
      console.error("Update failed", error);
    }
  };

  const total = pagination.total;
  const admitted = applications.filter((a) => a.status === "ADMITTED").length;
  const pending = applications.filter((a) => ["SUBMITTED", "UNDER_REVIEW", "AWAITING_TEST"].includes(a.status)).length;
  const rejected = applications.filter((a) => a.status === "REJECTED").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="p-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Admission Management</h1>
          <p className="text-sm text-primary/60 mt-0.5">
            Review and manage student applications.
          </p>
        </div>
      </div>

      {/* Stats */}
      <AdmissionStats total={total} admitted={admitted} pending={pending} rejected={rejected} />

      {/* Filters */}
      <div className="mt-6">
        <AdmissionFilters
          search={search}
          status={status}
          classFilter={classFilter}
          onSearchChange={setSearch}
          onStatusChange={setStatus}
          onClassChange={setClassFilter}
        />
      </div>

      {/* Bulk Delete Bar */}
      {selectedIds.length > 0 && (
        <div className="mt-4 flex items-center justify-between bg-destructive/10 border border-destructive/30 p-3 rounded-xl">
          <span className="text-sm text-destructive font-medium">
            {selectedIds.length} application(s) selected
          </span>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                <Trash2 />
                Delete Selected
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Delete {selectedIds.length} application{selectedIds.length === 1 ? "" : "s"}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  The selected applications will be permanently deleted. This cannot be undone.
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

      {/* Table */}
      <div className="mt-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <AdmissionsTable
            applications={applications}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onView={setSelectedId}
            onDelete={handleSingleDelete}
          />
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <nav aria-label="Applications pagination" className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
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
          ))}
        </nav>
      )}

      {/* Detail Modal */}
      {selectedId && (
        <AdmissionDetailModal
          applicationId={selectedId}
          onClose={() => setSelectedId(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </motion.div>
  );
}