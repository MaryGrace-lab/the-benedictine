"use client";

import React from "react";
import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => typeof window !== "undefined" && window.print()}
      className="text-sm text-primary hover:opacity-80 font-medium inline-flex items-center gap-1.5"
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>Print Report Card</span>
    </button>
  );
}
