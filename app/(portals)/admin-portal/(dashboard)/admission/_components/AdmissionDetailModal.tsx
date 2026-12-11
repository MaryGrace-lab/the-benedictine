"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  AlertCircle,
  Save,
  Loader2,
} from "lucide-react";
import { AdmissionDetailModalSkeleton } from "@/components/portals/skeletons";
import {
  ADMISSION_STATUS_CONFIG,
  formatAdmissionClass,
} from "./AdmissionsTable";

const WORKFLOW_STATUSES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "AWAITING_TEST",
  "TEST_SCHEDULED",
  "TEST_COMPLETED",
  "INTERVIEW_SCHEDULED",
  "ACCEPTED",
  "ADMITTED",
  "REJECTED",
] as const;

interface ApplicationDetail {
  id: string;
  registrationNumber: string;
  status: string;
  surname: string;
  firstName: string;
  middleName: string | null;
  gender: string;
  dateOfBirth: string;
  placeOfBirth: string;
  nationality: string;
  stateOfOrigin: string;
  lga: string;
  religion: string;
  bloodGroup: string | null;
  genotype: string | null;
  fatherName: string;
  motherName: string;
  guardianName: string | null;
  occupation: string;
  email: string;
  phoneNumber: string;
  residentialAddress: string;
  emergencyContact: string;
  emergencyPhone: string;
  previousSchool: string | null;
  previousClass: string | null;
  applyingClass: string;
  session: string;
  allergies: string | null;
  medicalConditions: string | null;
  specialNeeds: string | null;
  emergencyMedicalInfo: string | null;
  birthCertificate: string | null;
  passportPhoto: string | null;
  previousResult: string | null;
  medicalReport: string | null;
  recommendationLetter: string | null;
  paymentStatus: string;
  notes: string | null;
  submittedAt: string | null;
}

interface Props {
  applicationId: string;
  onClose: () => void;
  onUpdate: (
    id: string,
    status: string | undefined,
    notes: string
  ) => Promise<void>;
}

export default function AdmissionDetailModal({
  applicationId,
  onClose,
  onUpdate,
}: Props) {
  const [data, setData] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusValue, setStatusValue] = useState("");
  const [notesValue, setNotesValue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchDetail = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/admission/${applicationId}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok || !json.application) {
          throw new Error(json.error || "Could not load application details.");
        }
        if (active) {
          setData(json.application);
          setStatusValue(json.application.status);
          setNotesValue(json.application.notes ?? "");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load application details."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchDetail();
    return () => {
      active = false;
    };
  }, [applicationId]);

  const handleSave = async (overrideStatus?: string) => {
    if (!data) return;
    setSaving(true);
    try {
      const targetStatus = overrideStatus ?? statusValue;
      const statusToSend = targetStatus !== data.status ? targetStatus : undefined;
      await onUpdate(data.id, statusToSend, notesValue);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        {loading ? (
          <>
            <DialogTitle className="sr-only">
              Loading admission application
            </DialogTitle>
            <AdmissionDetailModalSkeleton />
          </>
        ) : error || !data ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <AlertCircle className="size-10 text-destructive" aria-hidden="true" />
            <DialogTitle className="text-lg font-semibold">
              Unable to load application
            </DialogTitle>
            <DialogDescription>
              {error ?? "This application could not be found."}
            </DialogDescription>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        ) : (
          <>
            {/* Header */}
            <DialogHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b border-border p-5 pr-12 text-left sm:p-6 sm:pr-14">
              <div className="min-w-0">
                <DialogTitle className="truncate text-xl font-bold text-foreground">
                  {data.surname} {data.firstName} {data.middleName || ""}
                </DialogTitle>
                <DialogDescription className="font-mono text-sm text-muted-foreground">
                  {data.registrationNumber} ·{" "}
                  {formatAdmissionClass(data.applyingClass)} ({data.session})
                </DialogDescription>
              </div>
              <Badge
                variant={
                  ADMISSION_STATUS_CONFIG[data.status]?.color ?? "secondary"
                }
              >
                {ADMISSION_STATUS_CONFIG[data.status]?.label ?? data.status}
              </Badge>
            </DialogHeader>

            {/* Scrollable Body */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              {/* Personal */}
              <Card>
                <CardContent className="grid gap-2.5 p-4 text-sm sm:grid-cols-3">
                  <div>
                    <span className="text-muted-foreground">Gender:</span>{" "}
                    <span className="font-medium capitalize">{data.gender}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">DOB:</span>{" "}
                    <span className="font-medium">{data.dateOfBirth}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Nationality:</span>{" "}
                    <span className="font-medium">{data.nationality}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">State:</span>{" "}
                    <span className="font-medium">{data.stateOfOrigin}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">LGA:</span>{" "}
                    <span className="font-medium">{data.lga}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Religion:</span>{" "}
                    <span className="font-medium capitalize">
                      {data.religion}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Parent / Contact */}
              <Card>
                <CardContent className="grid gap-2 p-4 text-sm sm:grid-cols-2">
                  <p>
                    <span className="text-muted-foreground">Father:</span>{" "}
                    <span className="font-medium">{data.fatherName}</span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Mother:</span>{" "}
                    <span className="font-medium">{data.motherName}</span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Email:</span>{" "}
                    <span className="font-medium break-all">{data.email}</span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Phone:</span>{" "}
                    <span className="font-medium">{data.phoneNumber}</span>
                  </p>
                  <p className="sm:col-span-2">
                    <span className="text-muted-foreground">Address:</span>{" "}
                    <span className="font-medium">
                      {data.residentialAddress}
                    </span>
                  </p>
                </CardContent>
              </Card>

              {/* Academic & Medical */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Card>
                  <CardContent className="space-y-1.5 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Academic Background
                    </p>
                    <p>
                      <span className="text-muted-foreground">Applying:</span>{" "}
                      <span className="font-medium">
                        {formatAdmissionClass(data.applyingClass)}
                      </span>
                    </p>
                    <p>
                      <span className="text-muted-foreground">Prev School:</span>{" "}
                      <span className="font-medium">
                        {data.previousSchool || "—"}
                      </span>
                    </p>
                    <p>
                      <span className="text-muted-foreground">Prev Class:</span>{" "}
                      <span className="font-medium">
                        {data.previousClass || "—"}
                      </span>
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-1.5 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Medical Notes
                    </p>
                    <p>
                      <span className="text-muted-foreground">Allergies:</span>{" "}
                      {data.allergies || "None"}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Conditions:</span>{" "}
                      {data.medicalConditions || "None"}
                    </p>
                    <p>
                      <span className="text-muted-foreground">
                        Special Needs:
                      </span>{" "}
                      {data.specialNeeds || "None"}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Documents */}
              <Card>
                <CardContent className="p-4">
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Uploaded Documents
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "Passport Photo", url: data.passportPhoto },
                      { label: "Birth Certificate", url: data.birthCertificate },
                      { label: "Previous Result", url: data.previousResult },
                      { label: "Medical Report", url: data.medicalReport },
                      {
                        label: "Recommendation",
                        url: data.recommendationLetter,
                      },
                    ]
                      .filter((d): d is { label: string; url: string } =>
                        Boolean(d.url)
                      )
                      .map((doc) => (
                        <a
                          key={doc.label}
                          href={`/api/admission/view-file?url=${encodeURIComponent(doc.url)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-center gap-1.5 rounded-lg border border-success/30 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success transition-colors hover:bg-success/15"
                        >
                          <FileText className="size-3.5" aria-hidden="true" />
                          {doc.label}
                          <ExternalLink
                            className="size-3 opacity-70 transition-opacity group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </a>
                      ))}
                    {!data.passportPhoto &&
                      !data.birthCertificate &&
                      !data.previousResult &&
                      !data.medicalReport &&
                      !data.recommendationLetter && (
                        <span className="text-xs text-muted-foreground">
                          No documents uploaded
                        </span>
                      )}
                  </div>
                  {(data.status === "ACCEPTED" || data.status === "ADMITTED") && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <a
                        href={`/api/admission/letter?id=${encodeURIComponent(data.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
                      >
                        <FileText className="size-3.5" aria-hidden="true" />
                        Download Official Admission Letter (PDF)
                        <ExternalLink className="size-3 opacity-80" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Workflow Status & Admin Notes */}
              <Card>
                <CardContent className="space-y-4 p-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="admission-workflow-status">
                        Application Stage
                      </Label>
                      <Select
                        value={statusValue}
                        onValueChange={setStatusValue}
                      >
                        <SelectTrigger id="admission-workflow-status">
                          <SelectValue placeholder="Select stage" />
                        </SelectTrigger>
                        <SelectContent>
                          {WORKFLOW_STATUSES.map((st) => (
                            <SelectItem key={st} value={st}>
                              {ADMISSION_STATUS_CONFIG[st]?.label ?? st}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={saving}
                        onClick={() => handleSave()}
                        className="w-full gap-1.5 sm:w-auto"
                      >
                        {saving ? (
                          <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Save className="size-4" aria-hidden="true" />
                        )}
                        Save Stage &amp; Notes
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admission-admin-notes">
                      Internal Admissions Notes
                    </Label>
                    <Textarea
                      id="admission-admin-notes"
                      rows={3}
                      placeholder="Record interview impressions, test scores, or follow-up items..."
                      value={notesValue}
                      onChange={(e) => setNotesValue(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Footer Quick Decisions */}
            <DialogFooter className="flex-row items-center justify-between gap-2 border-t border-border p-4 sm:justify-between sm:p-5">
              <Button
                variant="outline"
                disabled={saving}
                className="border-destructive/30 text-destructive hover:bg-destructive/10"
                onClick={() => handleSave("REJECTED")}
              >
                <XCircle className="size-4" aria-hidden="true" />
                Reject
              </Button>
              <Button
                disabled={saving}
                className="bg-success text-success-foreground hover:bg-success/90"
                onClick={() => handleSave("ADMITTED")}
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Admit Student
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
