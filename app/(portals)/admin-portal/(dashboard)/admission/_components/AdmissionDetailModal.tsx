"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, CheckCircle, XCircle, Clock, FileText, ExternalLink } from "lucide-react";

const statusConfig: Record<string, { label: string; color: "default" | "secondary" | "success" | "warning" | "destructive" }> = {
  DRAFT: { label: "Draft", color: "secondary" },
  SUBMITTED: { label: "Submitted", color: "default" },
  UNDER_REVIEW: { label: "Under Review", color: "warning" },
  AWAITING_TEST: { label: "Awaiting Test", color: "warning" },
  TEST_SCHEDULED: { label: "Test Scheduled", color: "default" },
  TEST_COMPLETED: { label: "Test Completed", color: "success" },
  INTERVIEW_SCHEDULED: { label: "Interview Scheduled", color: "default" },
  ACCEPTED: { label: "Accepted", color: "success" },
  REJECTED: { label: "Rejected", color: "destructive" },
  ADMITTED: { label: "Admitted", color: "success" },
};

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
  onStatusChange: (id: string, status: string) => void;
}

export default function AdmissionDetailModal({ applicationId, onClose, onStatusChange }: Props) {
  const [data, setData] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await fetch(`/api/admission/${applicationId}`);
        const json = await res.json();
        setData(json.application);
      } catch (error) {
        console.error("Failed to fetch", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [applicationId]);

  if (loading) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="flex w-auto items-center justify-center p-8" showCloseButton={false}>
          <DialogTitle className="sr-only">Loading application</DialogTitle>
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        </DialogContent>
      </Dialog>
    );
  }

  if (!data) return null;

  const status = statusConfig[data.status];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
          {/* Header */}
          <DialogHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b border-border p-5 pr-12 text-left sm:p-6 sm:pr-14">
            <div className="min-w-0">
              <DialogTitle className="truncate text-xl font-bold text-foreground">
                {data.surname} {data.firstName} {data.middleName || ""}
              </DialogTitle>
              <DialogDescription className="font-mono text-sm text-muted-foreground">
                {data.registrationNumber}
              </DialogDescription>
            </div>
            <Badge variant={status?.color ?? "secondary"}>{status?.label ?? data.status}</Badge>
          </DialogHeader>

          {/* Body */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
            {/* Personal */}
            <Card>
              <CardContent className="p-4 grid gap-2 sm:grid-cols-3 text-sm">
                <div><span className="text-muted-foreground">Gender:</span> <span className="capitalize font-medium">{data.gender}</span></div>
                <div><span className="text-muted-foreground">DOB:</span> <span className="font-medium">{data.dateOfBirth}</span></div>
                <div><span className="text-muted-foreground">Nationality:</span> <span className="font-medium">{data.nationality}</span></div>
                <div><span className="text-muted-foreground">State:</span> <span className="font-medium">{data.stateOfOrigin}</span></div>
                <div><span className="text-muted-foreground">LGA:</span> <span className="font-medium">{data.lga}</span></div>
                <div><span className="text-muted-foreground">Religion:</span> <span className="font-medium capitalize">{data.religion}</span></div>
              </CardContent>
            </Card>

            {/* Parent */}
            <Card>
              <CardContent className="p-4 text-sm space-y-2">
                <p><span className="text-muted-foreground">Father:</span> {data.fatherName}</p>
                <p><span className="text-muted-foreground">Mother:</span> {data.motherName}</p>
                <p><span className="text-muted-foreground">Email:</span> {data.email}</p>
                <p><span className="text-muted-foreground">Phone:</span> {data.phoneNumber}</p>
                <p><span className="text-muted-foreground">Address:</span> {data.residentialAddress}</p>
              </CardContent>
            </Card>

            {/* Academic */}
            <Card>
              <CardContent className="p-4 grid gap-2 sm:grid-cols-2 text-sm">
                <div><span className="text-muted-foreground">Class:</span> <span className="font-medium">{data.applyingClass}</span></div>
                <div><span className="text-muted-foreground">Session:</span> <span className="font-medium">{data.session}</span></div>
                <div><span className="text-muted-foreground">Prev School:</span> <span className="font-medium">{data.previousSchool || "—"}</span></div>
                <div><span className="text-muted-foreground">Prev Class:</span> <span className="font-medium">{data.previousClass || "—"}</span></div>
              </CardContent>
            </Card>

            {/* Medical */}
            <Card>
              <CardContent className="p-4 text-sm space-y-1">
                <p><span className="text-muted-foreground">Allergies:</span> {data.allergies || "None"}</p>
                <p><span className="text-muted-foreground">Conditions:</span> {data.medicalConditions || "None"}</p>
                <p><span className="text-muted-foreground">Special Needs:</span> {data.specialNeeds || "None"}</p>
              </CardContent>
            </Card>

{/* Documents */}
<Card>
  <CardContent className="p-4">
    <p className="text-sm font-medium mb-2">Documents</p>
    <div className="flex flex-wrap gap-2">
      {data.passportPhoto && (
        <a
          href={`/api/admission/view-file?url=${encodeURIComponent(data.passportPhoto)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success/10 text-success text-xs font-semibold hover:bg-success/10 transition-all border border-success/30 hover:border-success/30 hover:shadow-sm cursor-pointer"
          title="Click to view"
        >
          <FileText className="h-3 w-3" />
          Passport
          <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
        </a>
      )}
      {data.birthCertificate && (
        <a
          href={`/api/admission/view-file?url=${encodeURIComponent(data.birthCertificate)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success/10 text-success text-xs font-semibold hover:bg-success/10 transition-all border border-success/30 hover:border-success/30 hover:shadow-sm cursor-pointer"
          title="Click to view"
        >
          <FileText className="h-3 w-3" />
          Birth Cert
          <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
        </a>
      )}
      {data.previousResult && (
        <a
          href={`/api/admission/view-file?url=${encodeURIComponent(data.previousResult)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success/10 text-success text-xs font-semibold hover:bg-success/10 transition-all border border-success/30 hover:border-success/30 hover:shadow-sm cursor-pointer"
          title="Click to view"
        >
          <FileText className="h-3 w-3" />
          Results
          <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
        </a>
      )}
      {data.medicalReport && (
        <a
          href={`/api/admission/view-file?url=${encodeURIComponent(data.medicalReport)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success/10 text-success text-xs font-semibold hover:bg-success/10 transition-all border border-success/30 hover:border-success/30 hover:shadow-sm cursor-pointer"
          title="Click to view"
        >
          <FileText className="h-3 w-3" />
          Medical
          <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
        </a>
      )}
      {data.recommendationLetter && (
        <a
          href={`/api/admission/view-file?url=${encodeURIComponent(data.recommendationLetter)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success/10 text-success text-xs font-semibold hover:bg-success/10 transition-all border border-success/30 hover:border-success/30 hover:shadow-sm cursor-pointer"
          title="Click to view"
        >
          <FileText className="h-3 w-3" />
          Recommendation
          <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
        </a>
      )}
      {!data.passportPhoto && !data.birthCertificate && !data.previousResult && !data.medicalReport && !data.recommendationLetter && (
        <span className="text-xs text-muted-foreground">No documents uploaded</span>
      )}
    </div>
  </CardContent>
</Card>
          </div>

          {/* Actions */}
          <DialogFooter className="flex-row items-center justify-between gap-2 border-t border-border p-5 sm:justify-between sm:p-6">
            <Button
              variant="outline"
              className="border-destructive/30 text-destructive hover:bg-destructive/10"
              onClick={() => onStatusChange(data.id, "REJECTED")}
            >
              <XCircle className="h-4 w-4" />
              Reject
            </Button>
            <div className="flex gap-2">
              <Button
                className="bg-success text-success-foreground hover:bg-success/90"
                onClick={() => onStatusChange(data.id, "ADMITTED")}
              >
                <CheckCircle className="h-4 w-4" />
                Admit
              </Button>
            </div>
          </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}