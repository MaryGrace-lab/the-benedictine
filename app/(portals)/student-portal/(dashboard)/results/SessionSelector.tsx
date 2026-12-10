"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatTerm } from "@/lib/constants";

interface SessionOption {
  id: string;
  year: string;
  term: string;
  isActive: boolean;
}

export default function SessionSelector({
  sessions,
  currentSessionId,
}: {
  sessions: SessionOption[];
  currentSessionId: string;
}) {
  const router = useRouter();

  return (
    <div className="flex items-center gap-2 w-full sm:w-auto">
      <CalendarDays className="h-4 w-4 text-primary shrink-0" />
      <Select
        value={currentSessionId}
        onValueChange={(id) =>
          router.push(`/student-portal/results?session=${encodeURIComponent(id)}`)
        }
      >
        <SelectTrigger className="w-full sm:w-64">
          <SelectValue placeholder="Select session" />
        </SelectTrigger>
        <SelectContent>
          {sessions.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.year} · {formatTerm(s.term)}
              {s.isActive ? " (Active)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
