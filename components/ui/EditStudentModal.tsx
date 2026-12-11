"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALL_STUDENT_CLASSES,
  STUDENT_STREAMS,
  requiresStream,
} from "@/lib/constants";

export type EditableStudent = {
  studentId: string;
  schoolId?: string | null;
  firstName: string;
  lastName: string;
  gender?: string | null;
  class: string;
  studentType?: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  student: EditableStudent | null;
  onSuccess: () => void;
};

export default function EditStudentModal({
  isOpen,
  onClose,
  student,
  onSuccess,
}: Props) {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState<string>("");
  const [studentId, setStudentId] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [studentClass, setStudentClass] = useState<string>("JSS 1");
  const [studentType, setStudentType] = useState<string>("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (student && isOpen) {
      setFirstName(student.firstName);
      setLastName(student.lastName);
      setGender(student.gender || "");
      setStudentId(student.studentId);
      setSchoolId(student.schoolId || "");
      setStudentClass(student.class);
      setStudentType(student.studentType || "");
      setGuardianName(student.guardianName || "");
      setGuardianPhone(student.guardianPhone || "");
    }
  }, [student, isOpen]);

  const needsStream = requiresStream(studentClass);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    if (!firstName.trim() || !lastName.trim() || !studentId.trim() || !schoolId.trim()) {
      toast.error("First name, last name, School ID, and Card ID are required.");
      return;
    }

    if (needsStream && !studentType) {
      toast.error("Please select a department (Science, Art, or Commercial).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/students/edit", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalStudentId: student.studentId,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          gender: gender || null,
          studentId: studentId.trim(),
          schoolId: schoolId.trim(),
          studentClass,
          studentType: needsStream ? studentType : null,
          guardianName: guardianName.trim() || null,
          guardianPhone: guardianPhone.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update student");
        return;
      }

      toast.success("Student record updated");
      router.refresh();
      onSuccess();
      onClose();
    } catch {
      toast.error("Network error while updating student");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !loading && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Student Profile</DialogTitle>
          <DialogDescription>
            Update personal, login ID, class, or guardian details. Changes
            reflect immediately across all portals.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="edit-firstName">First Name</Label>
              <Input
                id="edit-firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-lastName">Last Name</Label>
              <Input
                id="edit-lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="edit-schoolId">School ID</Label>
              <Input
                id="edit-schoolId"
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                placeholder="e.g. TBA/2026/0123"
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-studentId">Card ID</Label>
              <Input
                id="edit-studentId"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <Select
                value={gender || "NONE"}
                onValueChange={(val) => setGender(val === "NONE" ? "" : val)}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not specified</SelectItem>
                  <SelectItem value="MALE">Male</SelectItem>
                  <SelectItem value="FEMALE">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select
                value={studentClass}
                onValueChange={(val) => {
                  setStudentClass(val);
                  if (!requiresStream(val)) setStudentType("");
                }}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ALL_STUDENT_CLASSES.map((cls) => (
                    <SelectItem key={cls} value={cls}>
                      {cls}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {needsStream && (
            <div className="space-y-1.5">
              <Label>Department / Stream</Label>
              <Select
                value={studentType}
                onValueChange={setStudentType}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select stream" />
                </SelectTrigger>
                <SelectContent>
                  {STUDENT_STREAMS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s.charAt(0) + s.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="edit-guardianName">Guardian Name</Label>
              <Input
                id="edit-guardianName"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="Optional"
                disabled={loading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-guardianPhone">Guardian Phone</Label>
              <Input
                id="edit-guardianPhone"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="Optional"
                disabled={loading}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="gap-1.5">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
