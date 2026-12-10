"use client";

import React, { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Loader2 } from "lucide-react";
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
  const [isPending, startTransition] = useTransition();

  const handleChange = (id: string) => {
    startTransition(() => {
      router.push(`/student-portal/results?session=${encodeURIComponent(id)}`);
    });
  };

  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      {isPending ? (
        <Loader2
          className="size-4 shrink-0 animate-spin text-primary"
          aria-hidden="true"
        />
      ) : (
        <CalendarDays
          className="size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
      )}
      <Select
        value={currentSessionId}
        onValueChange={handleChange}
        disabled={isPending}
      >
        <SelectTrigger
          className="w-full sm:w-64"
          aria-label="Select academic session"
        >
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
      {isPending && (
        <span className="text-xs text-muted-foreground" role="status">
          Loading term...
        </span>
      )}
    </div>
  );
}
