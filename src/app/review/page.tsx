"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, CheckCircle2, Star } from "lucide-react";
import { MonthPicker } from "@/components/MonthPicker";
import { getCalendarWeeksForMonth, getCurrentWeekNumber, getMonthKey } from "@/lib/dates";
import type { WeeklyReview } from "@/lib/types";

export default function ReviewPage() {
  const [month, setMonth] = useState(getMonthKey());
  const weeks = getCalendarWeeksForMonth(month);
  const [weekNumber, setWeekNumber] = useState(() => getCurrentWeekNumber(getMonthKey()));
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);

  const [wins, setWins] = useState("");
  const [misses, setMisses] = useState("");
  const [nextFocus, setNextFocus] = useState("");
  const [energy, setEnergy] = useState(4);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/reviews?month=${month}`);
    const json = await res.json();
    const list: WeeklyReview[] = json.reviews || [];
    setReviews(list);
    const current = list.find((r) => r.week_number === weekNumber);
    if (current) {
      setWins(current.wins);
      setMisses(current.misses);
      setNextFocus(current.next_week_focus);
      setEnergy(current.energy_score);
    } else {
      setWins("");
      setMisses("");
      setNextFocus("");
      setEnergy(4);
    }
  }, [month, weekNumber]);

  useEffect(() => {
    load();
  }, [load]);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        month_key: month,
        week_number: weekNumber,
        wins,
        misses,
        next_week_focus: nextFocus,
        energy_score: energy,
      }),
    });
    setSavedMsg(`Week ${weekNumber} review saved!`);
    load();
    setTimeout(() => setSavedMsg(null), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight flex items-center gap-2 text-[#000000]">
            <ClipboardCheck className="w-6 h-6 text-[#5C4E4E]" />
            5-Minute Sunday Review
          </h1>
          <p className="text-sm text-[#5C4E4E]">
            Turn raw logs from all 3 branches into weekly clarity and next-week focus.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MonthPicker month={month} onChange={setMonth} />
          <select
            className="input w-auto"
            value={weekNumber}
            onChange={(e) => setWeekNumber(Number(e.target.value))}
          >
            {weeks.map((w) => (
              <option key={w.weekNumber} value={w.weekNumber}>
                Week {w.weekNumber} ({w.label})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <form onSubmit={submitReview} className="card p-6 lg:col-span-2 space-y-4">
          <div>
            <label className="label">Wins this week (Finance, Skills, Fitness)</label>
            <textarea
              className="input min-h-[90px]"
              placeholder="e.g., Stayed under petrol budget, hit 120g protein 5/7 days, finished DSA trees..."
              value={wins}
              onChange={(e) => setWins(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Misses / Friction points</label>
            <textarea
              className="input min-h-[90px]"
              placeholder="e.g., Forgot to attach 2 UPI screenshots, skipped Friday swim..."
              value={misses}
              onChange={(e) => setMisses(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Top focus for next week</label>
            <textarea
              className="input min-h-[80px]"
              placeholder="One concrete outcome per active pillar..."
              value={nextFocus}
              onChange={(e) => setNextFocus(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#5C4E4E] mr-1">Energy Score:</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setEnergy(n)}
                  className={`p-1 rounded cursor-pointer ${
                    n <= energy ? "text-[#000000]" : "text-[#988686]/60"
                  }`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
            <button type="submit" className="btn-primary">
              Save Week {weekNumber} Review
            </button>
          </div>
          {savedMsg && (
            <div className="text-xs text-[#000000] font-medium flex items-center gap-1.5 pt-1">
              <CheckCircle2 className="w-4 h-4" /> {savedMsg}
            </div>
          )}
        </form>

        <div className="card p-5 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#000000]">
            Saved Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-xs text-[#988686]">No reviews logged for this month yet.</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setWeekNumber(r.week_number)}
                  className="w-full text-left p-3 rounded-xl border border-[#988686]/60 bg-[#ECEBEB]/50 hover:bg-[#ECEBEB] space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#000000]">
                    <span>Week {r.week_number}</span>
                    <span className="text-[#5C4E4E]">{"★".repeat(r.energy_score)}</span>
                  </div>
                  <p className="text-[11px] text-[#5C4E4E] line-clamp-2">{r.wins || r.next_week_focus}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
