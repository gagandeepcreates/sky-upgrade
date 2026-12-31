"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  formatMonthLabel,
  getNextMonthKey,
  getPreviousMonthKey,
  MIN_MONTH_KEY,
} from "@/lib/dates";

export function MonthPicker({
  month,
  onChange,
}: {
  month: string;
  onChange: (nextMonth: string) => void;
}) {
  const isAtMin = month <= MIN_MONTH_KEY;
  return (
    <div className="inline-flex items-center gap-1 bg-[#F5F4F4] border border-[#988686]/70 rounded-lg p-1">
      <button
        type="button"
        disabled={isAtMin}
        onClick={() => onChange(getPreviousMonthKey(month))}
        className="p-1 rounded-md hover:bg-[#988686]/25 text-[#5C4E4E] hover:text-[#000000] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        aria-label="Previous month"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="px-2.5 text-sm font-medium text-[#000000] min-w-[132px] text-center">
        {formatMonthLabel(month)}
      </span>
      <button
        type="button"
        onClick={() => onChange(getNextMonthKey(month))}
        className="p-1 rounded-md hover:bg-[#988686]/25 text-[#5C4E4E] hover:text-[#000000] cursor-pointer"
        aria-label="Next month"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
