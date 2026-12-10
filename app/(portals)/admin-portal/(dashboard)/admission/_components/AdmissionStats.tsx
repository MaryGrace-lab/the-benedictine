"use client";

import { Users, UserCheck, Clock, UserX } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface StatsProps {
  total: number;
  admitted: number;
  pending: number;
  rejected: number;
}

export default function AdmissionStats({
  total,
  admitted,
  pending,
  rejected,
}: StatsProps) {
  const stats = [
    {
      label: "Total Applications",
      value: total,
      icon: Users,
      tint: "bg-primary/10 text-primary",
    },
    {
      label: "Accepted / Admitted",
      value: admitted,
      icon: UserCheck,
      tint: "bg-success/15 text-success",
    },
    {
      label: "In Review",
      value: pending,
      icon: Clock,
      tint: "bg-warning/20 text-warning-foreground dark:text-warning",
    },
    {
      label: "Rejected",
      value: rejected,
      icon: UserX,
      tint: "bg-destructive/15 text-destructive",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} className="py-4">
            <CardContent className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {stat.value}
                </p>
              </div>
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${stat.tint}`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
