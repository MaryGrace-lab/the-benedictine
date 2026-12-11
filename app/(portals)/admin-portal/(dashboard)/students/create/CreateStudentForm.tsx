"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  FileSpreadsheet,
  Download,
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import StudentCard from "@/components/ui/StudentCard";
import {
  SCHOOL_CLASSES,
  STUDENT_STREAMS,
  requiresStream,
} from "@/lib/constants";
import {
  parseSpreadsheetFile,
  downloadCsvFile,
  downloadXlsxFile,
  getCellByAliases,
} from "@/lib/spreadsheets";

interface CreatedCardData {
  studentName: string;
  studentId: string;
  schoolId: string | null;
  password: string;
  pin: string;
  studentClass: string;
}

interface ParsedStudentRow {
  rowNum: number;
  firstName: string;
  lastName: string;
  studentId: string;
  schoolId: string;
  gender: "MALE" | "FEMALE" | null;
  studentClass: string;
  studentType: "SCIENCE" | "ART" | "COMMERCIAL" | null;
  guardianName: string;
  guardianPhone: string;
  error?: string;
}

interface BulkCreatedCredential {
  studentId: string;
  schoolId: string | null;
  firstName: string;
  lastName: string;
  class: string;
  studentType: string | null;
  temporaryPassword: string;
  pin: string;
}

const VALID_CLASS_SET = new Set<string>(SCHOOL_CLASSES);
const VALID_STREAM_SET = new Set<string>(STUDENT_STREAMS);

function normalizeClassInput(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, " ");
  if (VALID_CLASS_SET.has(cleaned)) return cleaned;
  // Normalize "JSS1" -> "JSS 1", "SSS2" -> "SSS 2"
  const match = cleaned.match(/^(JSS|SSS)\s*([1-3])$/);
  if (match) return `${match[1]} ${match[2]}`;
  return cleaned;
}

export default function CreateStudentForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Single student form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState<string>("NONE");
  const [schoolId, setSchoolId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentClass, setStudentClass] = useState<string>("");
  const [studentType, setStudentType] = useState<string>("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdCard, setCreatedCard] = useState<CreatedCardData | null>(null);
  const [cardOpen, setCardOpen] = useState(false);

  // Bulk student import state
  const [bulkRows, setBulkRows] = useState<ParsedStudentRow[]>([]);
  const [bulkFileName, setBulkFileName] = useState("");
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkResult, setBulkResult] = useState<{
    created: BulkCreatedCredential[];
    failed: { row: number; studentId: string; reason: string }[];
  } | null>(null);

  const needsStream = requiresStream(studentClass);

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !schoolId.trim() || !studentId.trim()) {
      toast.error("First name, last name, School ID, and Card ID are required.");
      return;
    }
    if (!studentClass) {
      toast.error("Please select a class.");
      return;
    }
    if (
      password &&
      (password.length < 8 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[0-9]/.test(password))
    ) {
      toast.error(
        "Password must be at least 8 characters with an uppercase letter, a lowercase letter and a number."
      );
      return;
    }
    if (pin && !/^\d{4,6}$/.test(pin)) {
      toast.error("PIN must be 4–6 digits.");
      return;
    }
    if (needsStream && !studentType) {
      toast.error("Please select a department (Science, Art, or Commercial).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/students/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          gender: gender === "NONE" ? null : gender,
          schoolId: schoolId.trim(),
          studentId: studentId.trim(),
          studentClass,
          studentType: needsStream ? studentType : null,
          guardianName: guardianName.trim() || null,
          guardianPhone: guardianPhone.trim() || null,
          ...(password ? { password } : {}),
          ...(pin ? { pin } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create student");
        return;
      }

      toast.success(`Registered ${data.student.name}`);
      setCreatedCard({
        studentName: data.student.name,
        studentId: data.cardDetails.studentId,
        schoolId: data.cardDetails.schoolId,
        password: data.cardDetails.temporaryPassword,
        pin: data.cardDetails.pin,
        studentClass: data.student.class,
      });
      setCardOpen(true);

      // Reset form cleanly
      setFirstName("");
      setLastName("");
      setGender("NONE");
      setSchoolId("");
      setStudentId("");
      setStudentClass("");
      setStudentType("");
      setGuardianName("");
      setGuardianPhone("");
      setPassword("");
      setShowPassword(false);
      setPin("");
      router.refresh();
    } catch {
      toast.error("Network error while creating student");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadTemplate = async (format: "csv" | "xlsx") => {
    const headers = [
      "First Name",
      "Last Name",
      "Card ID",
      "School ID",
      "Class",
      "Department",
      "Gender",
      "Guardian Name",
      "Guardian Phone",
    ];
    const sampleRows = [
      [
        "Ada",
        "Okafor",
        "TBA/STU/2026/101",
        "TBA/2026/0101",
        "JSS 1",
        "",
        "FEMALE",
        "Mrs. Chidinma Okafor",
        "+2348012345678",
      ],
      [
        "Samuel",
        "Eze",
        "TBA/STU/2026/102",
        "TBA/2026/0102",
        "SSS 2",
        "SCIENCE",
        "MALE",
        "Mr. Peter Eze",
        "+2348098765432",
      ],
    ];
    if (format === "csv") {
      downloadCsvFile("benedictine_students_template.csv", headers, sampleRows);
    } else {
      await downloadXlsxFile(
        "benedictine_students_template.xlsx",
        headers,
        sampleRows
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkResult(null);

    try {
      const { rows } = await parseSpreadsheetFile(file);
      if (rows.length === 0) {
        toast.error("The uploaded spreadsheet is empty.");
        return;
      }

      const parsed: ParsedStudentRow[] = rows.map((raw, idx) => {
        const fName = getCellByAliases(raw, ["First Name", "firstName", "First"]);
        const lName = getCellByAliases(raw, ["Last Name", "lastName", "Surname", "Last"]);
        const cId = getCellByAliases(raw, ["Card ID", "studentId", "Student ID", "CardID"]);
        const sId = getCellByAliases(raw, ["School ID", "schoolId", "SchoolID", "Admission No"]);
        const cls = normalizeClassInput(
          getCellByAliases(raw, ["Class", "studentClass", "Grade"])
        );
        const rawStream = getCellByAliases(raw, ["Department", "Stream", "studentType"]).toUpperCase();
        const rawGender = getCellByAliases(raw, ["Gender", "Sex"]).toUpperCase();
        const gName = getCellByAliases(raw, ["Guardian Name", "guardianName", "Parent Name", "Parent"]);
        const gPhone = getCellByAliases(raw, ["Guardian Phone", "guardianPhone", "Parent Phone", "Phone"]);

        let genderVal: "MALE" | "FEMALE" | null = null;
        if (rawGender === "M" || rawGender === "MALE") genderVal = "MALE";
        else if (rawGender === "F" || rawGender === "FEMALE") genderVal = "FEMALE";

        const streamVal = VALID_STREAM_SET.has(rawStream)
          ? (rawStream as "SCIENCE" | "ART" | "COMMERCIAL")
          : null;

        let error: string | undefined;
        if (!fName || !lName) error = "Missing First or Last Name";
        else if (!cId) error = "Missing Card ID";
        else if (!sId) error = "Missing School ID (required for student login)";
        else if (!VALID_CLASS_SET.has(cls))
          error = `Invalid class "${cls}" (use JSS 1–SSS 3)`;
        else if (requiresStream(cls) && !streamVal)
          error = "SSS 2/3 requires Department (SCIENCE, ART, COMMERCIAL)";

        return {
          rowNum: idx + 1,
          firstName: fName,
          lastName: lName,
          studentId: cId,
          schoolId: sId,
          gender: genderVal,
          studentClass: cls,
          studentType: requiresStream(cls) ? streamVal : null,
          guardianName: gName,
          guardianPhone: gPhone,
          error,
        };
      });

      setBulkFileName(file.name);
      setBulkRows(parsed);
      const validCount = parsed.filter((r) => !r.error).length;
      toast.success(`Loaded ${parsed.length} rows (${validCount} valid).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not parse file");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const validBulkRows = bulkRows.filter((r) => !r.error);

  const handleBulkSubmit = async () => {
    if (validBulkRows.length === 0) {
      toast.error("No valid student rows to import.");
      return;
    }

    setBulkUploading(true);
    try {
      const res = await fetch("/api/students/bulk-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          students: validBulkRows.map((r) => ({
            firstName: r.firstName,
            lastName: r.lastName,
            studentId: r.studentId,
            schoolId: r.schoolId || null,
            gender: r.gender,
            studentClass: r.studentClass,
            studentType: r.studentType,
            guardianName: r.guardianName || null,
            guardianPhone: r.guardianPhone || null,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Bulk student import failed");
        return;
      }

      toast.success(data.message);
      setBulkResult({
        created: data.created || [],
        failed: data.failed || [],
      });
      setBulkRows([]);
      setBulkFileName("");
      router.refresh();
    } catch {
      toast.error("Network error during bulk student upload");
    } finally {
      setBulkUploading(false);
    }
  };

  const handleDownloadCredentials = async (format: "csv" | "xlsx") => {
    if (!bulkResult || bulkResult.created.length === 0) return;
    const headers = [
      "Student Name",
      "Card ID",
      "School ID",
      "Class",
      "Department",
      "Temporary Password",
      "Result PIN",
    ];
    const rows = bulkResult.created.map((c) => [
      `${c.firstName} ${c.lastName}`,
      c.studentId,
      c.schoolId || "",
      c.class,
      c.studentType || "",
      c.temporaryPassword,
      c.pin,
    ]);
    if (format === "csv") {
      downloadCsvFile("new_student_credentials.csv", headers, rows);
    } else {
      await downloadXlsxFile("new_student_credentials.xlsx", headers, rows);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Register Students
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Register an individual student with an instant ID card, or bulk-import
          multiple students from CSV or Excel.
        </p>
      </div>

      <Tabs defaultValue="single">
        <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto">
          <TabsTrigger value="single" className="gap-1.5">
            <UserPlus className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Single<span className="sr-only sm:not-sr-only"> Student</span>
            </span>
          </TabsTrigger>
          <TabsTrigger value="bulk" className="gap-1.5">
            <FileSpreadsheet className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Bulk Import
              <span className="sr-only sm:not-sr-only"> (CSV / Excel)</span>
            </span>
          </TabsTrigger>
        </TabsList>

        {/* ── Single Student Registration ── */}
        <TabsContent value="single">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">
                New Student Profile
              </CardTitle>
              <CardDescription>
                A secure initial password and 6-digit Result PIN are generated
                automatically upon registration.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSingleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="e.g. Chinedu"
                      required
                      disabled={submitting}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="e.g. Okoro"
                      required
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="schoolId">School ID</Label>
                    <Input
                      id="schoolId"
                      value={schoolId}
                      onChange={(e) => setSchoolId(e.target.value)}
                      placeholder="e.g. TBA/2026/0123"
                      required
                      disabled={submitting}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="studentId">Card ID (Portal Login)</Label>
                    <Input
                      id="studentId"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="e.g. TBA/STU/2026/001"
                      required
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label id="studentClassLabel">Class</Label>
                    <Select
                      value={studentClass}
                      onValueChange={(val) => {
                        setStudentClass(val);
                        if (!requiresStream(val)) setStudentType("");
                      }}
                      disabled={submitting}
                    >
                      <SelectTrigger aria-labelledby="studentClassLabel">
                        <SelectValue placeholder="Select Class" />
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

                  <div className="space-y-1.5">
                    <Label>Gender</Label>
                    <Select
                      value={gender}
                      onValueChange={setGender}
                      disabled={submitting}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Optional" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">Not specified</SelectItem>
                        <SelectItem value="MALE">Male</SelectItem>
                        <SelectItem value="FEMALE">Female</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {needsStream && (
                    <div className="space-y-1.5">
                      <Label>Department</Label>
                      <Select
                        value={studentType}
                        onValueChange={setStudentType}
                        disabled={submitting}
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
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="studentPassword">Password (Optional)</Label>
                    <div className="relative">
                      <Input
                        id="studentPassword"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Leave blank to auto-generate"
                        autoComplete="new-password"
                        maxLength={72}
                        className="pr-10"
                        aria-describedby="studentPasswordHelp"
                        disabled={submitting}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0.5 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        disabled={submitting}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p id="studentPasswordHelp" className="text-xs text-muted-foreground">
                      Min 8 characters, include uppercase &amp; number. Leave blank to
                      auto-generate.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="studentPin">PIN (Optional)</Label>
                    <Input
                      id="studentPin"
                      type="text"
                      inputMode="numeric"
                      pattern="\d{4,6}"
                      maxLength={6}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                      placeholder="4–6 digits"
                      autoComplete="off"
                      className="font-mono"
                      aria-describedby="studentPinHelp"
                      disabled={submitting}
                    />
                    <p id="studentPinHelp" className="text-xs text-muted-foreground">
                      Required by student to view results. Leave blank to
                      auto-generate.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="guardianName">Guardian Name (Optional)</Label>
                    <Input
                      id="guardianName"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="e.g. Mrs. Grace Okoro"
                      disabled={submitting}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="guardianPhone">Guardian Phone (Optional)</Label>
                    <Input
                      id="guardianPhone"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="e.g. +2348012345678"
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="gap-2 w-full sm:w-auto"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Registering...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" />
                        Register Student
                      </>
                    )}
                  </Button>
                  {createdCard && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCardOpen(true)}
                      className="gap-2 w-full sm:w-auto"
                    >
                      <CreditCard className="h-4 w-4" />
                      Re-open Last Student Card
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Bulk Student CSV/Excel Import ── */}
        <TabsContent value="bulk" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">
                Bulk Student Upload (CSV or Excel .xlsx)
              </CardTitle>
              <CardDescription>
                Download the template, fill in up to 250 students, upload to
                preview validation errors, and batch-generate student logins &amp;
                PINs in one click.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadTemplate("xlsx")}
                  className="gap-1.5"
                >
                  <Download className="h-4 w-4" />
                  Download Excel Template (.xlsx)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadTemplate("csv")}
                  className="gap-1.5"
                >
                  <Download className="h-4 w-4" />
                  Download CSV Template (.csv)
                </Button>
              </div>

              <div className="rounded-xl border-2 border-dashed border-border bg-muted/30 p-6 text-center space-y-3">
                <Upload className="h-8 w-8 mx-auto text-primary" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    {bulkFileName || "Choose a .csv or .xlsx student roster file"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Required columns: First Name, Last Name, School ID, Card ID,
                    Class (plus Department for SSS 2/3). Optional: Gender,
                    Guardian Name, Guardian Phone.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Select File
                </Button>
              </div>

              {bulkRows.length > 0 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Badge variant="success">
                        {validBulkRows.length} Valid
                      </Badge>
                      {bulkRows.length - validBulkRows.length > 0 && (
                        <Badge variant="destructive">
                          {bulkRows.length - validBulkRows.length} Invalid
                        </Badge>
                      )}
                    </div>
                    <Button
                      type="button"
                      onClick={handleBulkSubmit}
                      disabled={bulkUploading || validBulkRows.length === 0}
                      className="gap-2"
                    >
                      {bulkUploading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Importing {validBulkRows.length} Students...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4" />
                          Import {validBulkRows.length} Valid Students
                        </>
                      )}
                    </Button>
                  </div>

                  <Table ariaLabel="Bulk student import preview">
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Card ID</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bulkRows.slice(0, 50).map((r) => (
                        <TableRow key={r.rowNum}>
                          <TableCell className="text-xs text-muted-foreground">
                            {r.rowNum}
                          </TableCell>
                          <TableCell className="font-medium">
                            {r.firstName} {r.lastName}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {r.studentId || "—"}
                          </TableCell>
                          <TableCell>
                            {r.studentClass}
                            {r.studentType ? ` (${r.studentType})` : ""}
                          </TableCell>
                          <TableCell>
                            {r.error ? (
                              <Badge variant="destructive" className="gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                {r.error}
                              </Badge>
                            ) : (
                              <Badge variant="success" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Ready
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {bulkResult && (
                <div className="rounded-xl border border-success/30 bg-success/5 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-success font-semibold text-sm">
                      <CheckCircle2 className="h-5 w-5" />
                      Imported {bulkResult.created.length} student
                      {bulkResult.created.length === 1 ? "" : "s"} successfully
                    </div>
                    {bulkResult.created.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleDownloadCredentials("xlsx")}
                          className="gap-1.5"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download Credentials (.xlsx)
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownloadCredentials("csv")}
                          className="gap-1.5"
                        >
                          <Download className="h-3.5 w-3.5" />
                          CSV
                        </Button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Save the credentials sheet now — temporary passwords and
                    PINs are hashed immediately and cannot be viewed in
                    plaintext later.
                  </p>
                  {bulkResult.failed.length > 0 && (
                    <div className="text-xs text-destructive space-y-1 pt-1">
                      <p className="font-semibold">
                        Skipped ({bulkResult.failed.length}):
                      </p>
                      {bulkResult.failed.slice(0, 10).map((f) => (
                        <p key={`${f.row}-${f.studentId}`}>
                          Row {f.row} ({f.studentId}): {f.reason}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {createdCard && (
        <StudentCard
          studentName={createdCard.studentName}
          studentId={createdCard.studentId}
          schoolId={createdCard.schoolId}
          password={createdCard.password}
          pin={createdCard.pin}
          studentClass={createdCard.studentClass}
          isOpen={cardOpen}
          onClose={() => setCardOpen(false)}
        />
      )}
    </div>
  );
}
