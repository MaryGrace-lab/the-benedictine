"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";

const statusOptions = [
  { value: "ALL", label: "All Status" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "AWAITING_TEST", label: "Awaiting Test" },
  { value: "TEST_SCHEDULED", label: "Test Scheduled" },
  { value: "TEST_COMPLETED", label: "Test Completed" },
  { value: "INTERVIEW_SCHEDULED", label: "Interview Scheduled" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ADMITTED", label: "Admitted" },
];

const classOptions = [
  { value: "ALL", label: "All Classes" },
  { value: "pre-nursery-1", label: "Pre-Nursery 1" },
  { value: "pre-nursery-2", label: "Pre-Nursery 2" },
  { value: "nursery-1", label: "Nursery 1" },
  { value: "nursery-2", label: "Nursery 2" },
  { value: "nursery-3", label: "Nursery 3" },
  { value: "primary-1", label: "Primary 1" },
  { value: "primary-2", label: "Primary 2" },
  { value: "primary-3", label: "Primary 3" },
  { value: "primary-4", label: "Primary 4" },
  { value: "primary-5", label: "Primary 5" },
  { value: "primary-6", label: "Primary 6" },
  { value: "jss1", label: "JSS 1" },
  { value: "jss2", label: "JSS 2" },
  { value: "jss3", label: "JSS 3" },
  { value: "sss1", label: "SSS 1" },
  { value: "sss2", label: "SSS 2" },
  { value: "sss3", label: "SSS 3" },
];

interface FiltersProps {
  search: string;
  status: string;
  classFilter: string;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onClassChange: (value: string) => void;
}

export default function AdmissionFilters({
  search,
  status,
  classFilter,
  onSearchChange,
  onStatusChange,
  onClassChange,
}: FiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search applications"
          placeholder="Search by name, email, reg number..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
      <Select value={status} onValueChange={onStatusChange}>
        <SelectTrigger aria-label="Filter by status" className="w-full sm:w-48">
          <SelectValue placeholder="All Status" />
        </SelectTrigger>
        <SelectContent>
          {statusOptions.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={classFilter} onValueChange={onClassChange}>
        <SelectTrigger aria-label="Filter by class" className="w-full sm:w-44">
          <SelectValue placeholder="All Classes" />
        </SelectTrigger>
        <SelectContent>
          {classOptions.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
