"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

export interface ClassBreakdownItem {
  className: string;
  totalStudents: number;
  uploadedStudents: number;
  completionPct: number;
}

export default function ClassCompletionChart({
  data,
}: {
  data: ClassBreakdownItem[];
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis
            dataKey="className"
            tick={{ fontSize: 12 }}
            className="fill-muted-foreground"
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12 }}
            className="fill-muted-foreground"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "12px",
              color: "var(--foreground)",
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
            iconType="circle"
          />
          <Bar
            dataKey="totalStudents"
            name="Enrolled"
            fill="var(--chart-2)"
            radius={[6, 6, 0, 0]}
          />
          <Bar
            dataKey="uploadedStudents"
            name="Results Uploaded"
            fill="var(--chart-1)"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
