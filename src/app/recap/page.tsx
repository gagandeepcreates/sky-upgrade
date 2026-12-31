"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Printer, Award, Wallet, CalendarRange, Dumbbell, ClipboardCheck } from "lucide-react";
import { MonthPicker } from "@/components/MonthPicker";
import { formatINR, formatMonthLabel, getMonthKey } from "@/lib/dates";
import type { Expense, WeeklyPlan, WeeklyReview } from "@/lib/types";

interface RecapData {
  month: string;
  prevMonth: string;
  settings: { proof_threshold_inr: number };
  consistency: {
    score: number;
    budgetScore: number;
    skillScore: number;
    proteinScore: number;
    reviewScore: number;
  };
  finance: {
    totalIncome: number;
    prevTotalIncome: number;
    totalSpent: number;
    prevTotalSpent: number;
    netSavings: number;
    prevNetSavings: number;
    totalBudget: number;
    fixedSpent: number;
    variableSpent: number;
    routedSkillSpend: number;
    routedDietSpend: number;
    petrol: { spent: number; prevSpent: number; limit: number; momDeltaPct: number | null } | null;
    proofAudit: { verified: number; totalRequired: number };
    categoryBreakdown: Array<{
      id: string;
      name: string;
      kind: string;
      limit: number;
      spent: number;
      prevSpent: number;
      pctOfLimit: number;
      momDeltaPct: number | null;
      overBudget: boolean;
    }>;
    topExpenses: Expense[];
  };
  skills: {
    totalTargetSessions: number;
    totalCompletedSessions: number;
    completionPct: number;
    weeklySummary: Array<{
      weekNumber: number;
      label: string;
      plans: WeeklyPlan[];
      review: WeeklyReview | null;
    }>;
  };
  fitness: {
    monthlyFitness: {
      primary_activity_name: string | null;
      monthly_goal: string;
      protein_target_g: number;
      budget_limit_inr: number;
    };
    loggedDays: number;
    proteinHitDays: number;
    proteinHitPct: number;
    avgProtein: number;
    avgWater: number;
    avgSleep: number;
    workoutDays: number;
    longestStreak: number;
    startWeight: number | null;
    endWeight: number | null;
  };
  reviews: WeeklyReview[];
}

export default function MonthlyRecapPage() {
  const [month, setMonth] = useState(getMonthKey());
  const [data, setData] = useState<RecapData | null>(null);
  const [headlineNote, setHeadlineNote] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/recap?month=${month}`);
    const json = await res.json();
    setData(json);
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  function pctDelta(cur: number, prev: number): string {
    if (prev <= 0) return "No prior baseline";
    const diff = Math.round(((cur - prev) / prev) * 100);
    return `${diff >= 0 ? "+" : ""}${diff}% vs last mo`;
  }

  return (
    <div className="space-y-6">
      {/* Screen-only Controls */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#000000]">
            Monthly Recap PDF
          </h1>
          <p className="text-sm text-[#5C4E4E]">
            Print-ready A4 executive report across Finance, Skill Board, and Diet &amp; Fitness.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MonthPicker month={month} onChange={setMonth} />
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary"
          >
            <Printer className="w-4 h-4" />
            Save as PDF
          </button>
        </div>
      </div>

      {/* Optional Note before printing */}
      <div className="no-print card p-4">
        <label className="label">Optional Monthly Headline Note (included in PDF cover)</label>
        <input
          type="text"
          className="input"
          placeholder="e.g., Stayed disciplined on fuel spend and locked in my swimming routine."
          value={headlineNote}
          onChange={(e) => setHeadlineNote(e.target.value)}
        />
      </div>

      {!data ? (
        <div className="card p-10 text-center text-sm text-[#5C4E4E]">Building Monthly Recap...</div>
      ) : (
        <div className="print-sheet space-y-6">
          {/* SECTION 1: Cover & Consistency Scorecard */}
          <section className="card print-compact-card p-6 sm:p-8 print-avoid-break bg-[#F5F4F4]">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#988686]/50 pb-5">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C4E4E]">
                  Sky Upgrade • Monthly Life Recap
                </div>
                <h2 className="font-display text-4xl font-semibold text-[#000000] mt-1">
                  {formatMonthLabel(data.month)}
                </h2>
                {headlineNote && (
                  <p className="font-display italic text-sm text-[#5C4E4E] mt-2 max-w-xl">
                    &ldquo;{headlineNote}&rdquo;
                  </p>
                )}
              </div>
              <div className="shrink-0 bg-[#000000] text-[#F5F4F4] rounded-2xl px-6 py-4 text-center min-w-[140px]">
                <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-[#D1D0D0]">
                  <Award className="w-3.5 h-3.5" /> Consistency
                </div>
                <div className="font-display text-4xl font-bold mt-0.5">
                  {data.consistency.score}
                  <span className="text-base font-normal text-[#988686]">/100</span>
                </div>
              </div>
            </div>

            {/* Score Weights */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
              {[
                ["Budget Discipline (30%)", data.consistency.budgetScore],
                ["Skill Completion (30%)", data.consistency.skillScore],
                ["Protein Hit Rate (25%)", data.consistency.proteinScore],
                ["Weekly Reviews (15%)", data.consistency.reviewScore],
              ].map(([label, score]) => (
                <div key={String(label)} className="bg-[#ECEBEB] border border-[#988686]/50 rounded-xl p-3">
                  <div className="text-[11px] text-[#5C4E4E] font-medium">{label}</div>
                  <div className="text-xl font-bold text-[#000000] mt-0.5">{score}%</div>
                  <div className="h-1.5 bg-[#D1D0D0] rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#5C4E4E] rounded-full"
                      style={{ width: `${Math.min(100, Number(score))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 2: Finance Deep Dive */}
          <section className="card print-compact-card p-6 sm:p-8 print-avoid-break space-y-4">
            <div className="flex items-center justify-between border-b border-[#988686]/40 pb-3">
              <h3 className="font-display text-2xl font-semibold text-[#000000] flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#5C4E4E]" />
                Finance Summary
              </h3>
              <span className="text-xs text-[#5C4E4E]">
                Proof Audit:{" "}
                <strong className="text-[#000000]">
                  {data.finance.proofAudit.verified}/{data.finance.proofAudit.totalRequired}
                </strong>{" "}
                verified (≥ {formatINR(data.settings.proof_threshold_inr)})
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/40">
                <div className="text-[11px] text-[#5C4E4E]">Total Income</div>
                <div className="text-lg font-bold text-[#000000]">{formatINR(data.finance.totalIncome)}</div>
                <div className="text-[10px] text-[#5C4E4E]">{pctDelta(data.finance.totalIncome, data.finance.prevTotalIncome)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/40">
                <div className="text-[11px] text-[#5C4E4E]">Total Expenses</div>
                <div className="text-lg font-bold text-[#000000]">{formatINR(data.finance.totalSpent)}</div>
                <div className="text-[10px] text-[#5C4E4E]">{pctDelta(data.finance.totalSpent, data.finance.prevTotalSpent)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/40">
                <div className="text-[11px] text-[#5C4E4E]">Net Savings</div>
                <div className="text-lg font-bold text-[#000000]">{formatINR(data.finance.netSavings)}</div>
                <div className="text-[10px] text-[#5C4E4E]">Fixed {formatINR(data.finance.fixedSpent)} • Var {formatINR(data.finance.variableSpent)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/40">
                <div className="text-[11px] text-[#5C4E4E]">Auto-Routed Spend</div>
                <div className="text-lg font-bold text-[#000000]">
                  {formatINR(data.finance.routedSkillSpend + data.finance.routedDietSpend)}
                </div>
                <div className="text-[10px] text-[#5C4E4E]">
                  Skills {formatINR(data.finance.routedSkillSpend)} • Diet {formatINR(data.finance.routedDietSpend)}
                </div>
              </div>
            </div>

            {/* Category Breakdown Bars */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#5C4E4E]">
                Category Breakdown vs. Monthly Budget
              </div>
              {data.finance.categoryBreakdown.map((c) => (
                <div key={c.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#000000]">
                      {c.name}{" "}
                      <span className="text-[10px] uppercase text-[#988686]">({c.kind})</span>
                    </span>
                    <span className="text-[#5C4E4E]">
                      <strong className="text-[#000000]">{formatINR(c.spent)}</strong> /{" "}
                      {formatINR(c.limit)}
                      {c.momDeltaPct !== null && (
                        <span className="ml-2 text-[10px]">
                          ({c.momDeltaPct >= 0 ? "+" : ""}
                          {c.momDeltaPct}% MoM)
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 bg-[#D1D0D0] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, c.pctOfLimit)}%`,
                        backgroundColor: c.overBudget ? "#000000" : "#5C4E4E",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Top 5 Expenses */}
            <div className="pt-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#5C4E4E] mb-2">
                Top 5 Expenses
              </div>
              <table className="w-full text-xs">
                <thead className="bg-[#ECEBEB] text-[#5C4E4E] text-left">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Description</th>
                    <th className="px-3 py-2 font-semibold">Category</th>
                    <th className="px-3 py-2 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#988686]/25">
                  {data.finance.topExpenses.map((e) => (
                    <tr key={e.id}>
                      <td className="px-3 py-2 text-[#5C4E4E] whitespace-nowrap">{e.date}</td>
                      <td className="px-3 py-2 font-medium text-[#000000]">{e.note || e.category_name}</td>
                      <td className="px-3 py-2 text-[#5C4E4E]">{e.category_name}</td>
                      <td className="px-3 py-2 text-right font-semibold text-[#000000]">
                        {formatINR(e.amount_inr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* SECTION 3: Skills & Fitness */}
          <div className="print-two-col print-page-break-before grid lg:grid-cols-2 gap-6 print-avoid-break">
            <section className="card print-compact-card p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-[#988686]/40 pb-2.5">
                <h3 className="font-display text-xl font-semibold text-[#000000] flex items-center gap-2">
                  <CalendarRange className="w-5 h-5 text-[#5C4E4E]" />
                  Skill Board Recap
                </h3>
                <span className="text-xs font-semibold text-[#5C4E4E]">
                  {data.skills.totalCompletedSessions}/{data.skills.totalTargetSessions} sessions ({data.skills.completionPct}%)
                </span>
              </div>
              <div className="space-y-3">
                {data.skills.weeklySummary.map((w) => (
                  <div key={w.weekNumber} className="p-3 rounded-xl bg-[#ECEBEB]/70 border border-[#988686]/40 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#000000]">
                      <span>Week {w.weekNumber}</span>
                      <span className="text-[#5C4E4E] font-normal">{w.label}</span>
                    </div>
                    {w.plans.length === 0 ? (
                      <div className="text-[11px] text-[#988686]">No activities assigned.</div>
                    ) : (
                      w.plans.map((p) => (
                        <div key={p.id} className="text-xs flex items-center justify-between gap-2">
                          <span className="text-[#000000]">
                            {p.activity_name}{" "}
                            <span className="text-[10px] text-[#5C4E4E]">
                              ({p.activity_kind === "study" ? "Study" : "Skill"})
                            </span>
                          </span>
                          <span className="text-[#5C4E4E] font-medium">
                            {p.completed_sessions}/{p.target_sessions}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="card print-compact-card p-6 space-y-3">
              <div className="border-b border-[#988686]/40 pb-2.5">
                <h3 className="font-display text-xl font-semibold text-[#000000] flex items-center gap-2">
                  <Dumbbell className="w-5 h-5 text-[#5C4E4E]" />
                  Diet &amp; Fitness Recap
                </h3>
                <p className="text-xs text-[#5C4E4E] mt-0.5">
                  Focus: <strong className="text-[#000000]">{data.fitness.monthlyFitness.primary_activity_name || "General Fitness"}</strong>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/40">
                  <div className="text-[11px] text-[#5C4E4E]">Protein Hit Rate</div>
                  <div className="text-xl font-bold text-[#000000]">{data.fitness.proteinHitPct}%</div>
                  <div className="text-[10px] text-[#5C4E4E]">{data.fitness.proteinHitDays}/{data.fitness.loggedDays} logged days</div>
                </div>
                <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/40">
                  <div className="text-[11px] text-[#5C4E4E]">Avg Protein / Day</div>
                  <div className="text-xl font-bold text-[#000000]">{data.fitness.avgProtein}g</div>
                  <div className="text-[10px] text-[#5C4E4E]">Goal: {data.fitness.monthlyFitness.protein_target_g}g</div>
                </div>
                <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/40">
                  <div className="text-[11px] text-[#5C4E4E]">Workouts Done</div>
                  <div className="text-xl font-bold text-[#000000]">{data.fitness.workoutDays} days</div>
                  <div className="text-[10px] text-[#5C4E4E]">Best streak: {data.fitness.longestStreak}d</div>
                </div>
                <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/40">
                  <div className="text-[11px] text-[#5C4E4E]">Avg Water / Sleep</div>
                  <div className="text-xl font-bold text-[#000000]">{data.fitness.avgWater}L</div>
                  <div className="text-[10px] text-[#5C4E4E]">{data.fitness.avgSleep} hrs sleep</div>
                </div>
              </div>
              {data.fitness.startWeight !== null && data.fitness.endWeight !== null && (
                <div className="text-xs text-[#5C4E4E] p-3 rounded-xl border border-[#988686]/40 bg-white">
                  Body Weight Trend:{" "}
                  <strong className="text-[#000000]">
                    {data.fitness.startWeight} kg → {data.fitness.endWeight} kg
                  </strong>
                </div>
              )}
            </section>
          </div>

          {/* SECTION 4: Weekly Reviews */}
          <section className="card print-compact-card p-6 print-avoid-break space-y-3">
            <h3 className="font-display text-xl font-semibold text-[#000000] flex items-center gap-2 border-b border-[#988686]/40 pb-2.5">
              <ClipboardCheck className="w-5 h-5 text-[#5C4E4E]" />
              Weekly Reflections ({data.reviews.length})
            </h3>
            {data.reviews.length === 0 ? (
              <p className="text-xs text-[#988686]">No Sunday reviews logged for this month.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {data.reviews.map((r) => (
                  <div key={r.id} className="p-3.5 rounded-xl bg-[#ECEBEB]/70 border border-[#988686]/40 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-[#000000]">
                      <span>Week {r.week_number}</span>
                      <span className="text-[#5C4E4E]">{"★".repeat(r.energy_score)}</span>
                    </div>
                    {r.wins && (
                      <p className="text-[#000000]">
                        <strong>Wins:</strong> {r.wins}
                      </p>
                    )}
                    {r.misses && (
                      <p className="text-[#5C4E4E]">
                        <strong>Misses:</strong> {r.misses}
                      </p>
                    )}
                    {r.next_week_focus && (
                      <p className="text-[#5C4E4E]">
                        <strong>Next:</strong> {r.next_week_focus}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
