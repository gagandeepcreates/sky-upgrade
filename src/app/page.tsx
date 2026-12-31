"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
  Flame,
  Fuel,
  ClipboardCheck,
  FileText,
} from "lucide-react";
import { MonthPicker } from "@/components/MonthPicker";
import { CrossfadeImage } from "@/components/CrossfadeImage";
import { DOMAIN_IMAGES } from "@/lib/domainImages";
import { formatINR, formatMonthLabel, getMonthKey } from "@/lib/dates";
import type { Expense, WeeklyPlan } from "@/lib/types";

interface OverviewData {
  month: string;
  today: string;
  finance: {
    totalSpent: number;
    totalIncome: number;
    netSavings: number;
    totalBudget: number;
    pendingProofs: number;
    petrolSpent: number;
    petrolPrev: number;
    petrolLimit: number;
    topCategory: { name: string; spent: number; limit: number; pct: number; color: string } | null;
    recentExpenses: Expense[];
  };
  skills: {
    currentWeek: { weekNumber: number; label: string } | null;
    plans: WeeklyPlan[];
    completedCount: number;
  };
  fitness: {
    today: {
      protein_g: number;
      protein_target_g: number;
      water_liters: number;
      sleep_hours: number;
      workout_done: number;
    };
    monthlyFitness: { primary_activity_name: string | null; monthly_goal: string };
    workoutStreak: number;
    proteinHitsLast7: number;
  };
  hasReviewForCurrentWeek: boolean;
}

const MARQUEE_ITEMS = [
  "DISCIPLINE OVER MOTIVATION",
  "FINANCE LEDGER",
  "SWIMMING",
  "BADMINTON",
  "CHESS TACTICS",
  "DAILY PROTEIN",
  "STRENGTH & CONDITIONING",
  "WEEKLY REVIEW",
];

const GALLERY_TILES = [
  { label: "Studying", sub: "Deep focus & reading", images: DOMAIN_IMAGES.study, href: "/skills", idx: "01", delay: 0 },
  { label: "Swimming", sub: "Endurance & breath", images: DOMAIN_IMAGES.swimming, href: "/skills", idx: "02", delay: 650 },
  { label: "Badminton", sub: "Speed & agility", images: DOMAIN_IMAGES.badminton, href: "/skills", idx: "03", delay: 1300 },
  { label: "Chess", sub: "Pattern recognition", images: DOMAIN_IMAGES.chess, href: "/skills", idx: "04", delay: 1950 },
];

export default function OverviewPage() {
  const [month, setMonth] = useState(getMonthKey());
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/overview?month=${month}`);
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("sky-upgrade:refresh", handler);
    return () => window.removeEventListener("sky-upgrade:refresh", handler);
  }, [load]);

  const proteinPct = data
    ? Math.min(100, Math.round((data.fitness.today.protein_g / data.fitness.today.protein_target_g) * 100))
    : 0;
  const petrolPct = data
    ? Math.min(100, Math.round((data.finance.petrolSpent / Math.max(1, data.finance.petrolLimit)) * 100))
    : 0;
  const budgetPct = data
    ? Math.min(100, Math.round((data.finance.totalSpent / Math.max(1, data.finance.totalBudget)) * 100))
    : 0;

  return (
    <div className="space-y-8">
      {/* Editorial Hero Header */}
      <section className="jb-reveal relative border-b border-[#988686]/60 pb-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div className="jb-index text-[#5C4E4E] uppercase mb-1.5">
              Issue • {formatMonthLabel(month)} — Personal Operating System
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[1.02] text-[#000000]">
              Weekly <span className="italic font-normal text-[#5C4E4E]">Pulse</span>
            </h1>
            <p className="text-sm text-[#5C4E4E] mt-2.5 max-w-lg">
              One editorial cockpit linking your capital, craft, and conditioning — zero noise, pure signal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <MonthPicker month={month} onChange={setMonth} />
            <Link href="/recap" className="btn-secondary">
              <FileText className="w-4 h-4" />
              Monthly PDF
            </Link>
          </div>
        </div>
      </section>

      {/* Kinetic Marquee Ticker */}
      <div className="jb-reveal jb-delay-1 jb-marquee bg-[#000000] text-[#F5F4F4] rounded-full py-2.5 px-4 border border-[#000000]">
        <div className="jb-marquee-track text-[11px] font-medium tracking-[0.22em] uppercase">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((text, i) => (
            <span key={i} className="inline-flex items-center gap-6">
              <span>{text}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#988686]" />
            </span>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <div className="grid sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl h-64 animate-pulse bg-[#ECEBEB] border border-[#988686]/40" />
          ))}
        </div>
      ) : (
        <>
          {/* Editorial Photographic Pillar Cards */}
          <section className="grid md:grid-cols-3 gap-4">
            {/* 01 Finance */}
            <Link
              href="/finance"
              className="jb-reveal jb-delay-1 jb-photo-card h-72 flex flex-col justify-between p-5 group"
            >
              <CrossfadeImage images={DOMAIN_IMAGES.finance} intervalMs={2600} startDelayMs={0} showDots />
              <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-[#000000]/92 via-[#000000]/45 to-[#000000]/25" />
              <div className="relative z-10 flex items-center justify-between text-[#F5F4F4]/90">
                <span className="jb-index">01 / FINANCE</span>
                <span className="w-8 h-8 rounded-full bg-[#F5F4F4]/15 backdrop-blur border border-[#F5F4F4]/30 flex items-center justify-center group-hover:bg-[#F5F4F4] group-hover:text-[#000000] transition-colors">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <div className="relative z-10 text-[#F5F4F4]">
                <div className="font-display text-3xl font-semibold tracking-tight">
                  {formatINR(data.finance.totalSpent)}
                </div>
                <div className="text-xs text-[#D1D0D0] mt-0.5">
                  of {formatINR(data.finance.totalBudget)} monthly budget ({budgetPct}%)
                </div>
                <div className="h-1 bg-[#F5F4F4]/25 rounded-full mt-3 overflow-hidden">
                  <div
                    className="h-full bg-[#F5F4F4] rounded-full transition-all duration-700"
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
              </div>
            </Link>

            {/* 02 Skill Board */}
            <Link
              href="/skills"
              className="jb-reveal jb-delay-2 jb-photo-card h-72 flex flex-col justify-between p-5 group"
            >
              <CrossfadeImage images={DOMAIN_IMAGES.sports} intervalMs={2700} startDelayMs={800} showDots />
              <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-[#000000]/92 via-[#000000]/45 to-[#000000]/25" />
              <div className="relative z-10 flex items-center justify-between text-[#F5F4F4]/90">
                <span className="jb-index">02 / SKILL BOARD</span>
                <span className="w-8 h-8 rounded-full bg-[#F5F4F4]/15 backdrop-blur border border-[#F5F4F4]/30 flex items-center justify-center group-hover:bg-[#F5F4F4] group-hover:text-[#000000] transition-colors">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <div className="relative z-10 text-[#F5F4F4]">
                <div className="font-display text-3xl font-semibold tracking-tight">
                  {data.skills.completedCount}/{data.skills.plans.length}{" "}
                  <span className="text-base italic font-normal text-[#D1D0D0]">done</span>
                </div>
                <div className="text-xs text-[#D1D0D0] mt-0.5">
                  Week {data.skills.currentWeek?.weekNumber} • {data.skills.currentWeek?.label}
                </div>
                <div className="text-[11px] text-[#F5F4F4]/90 mt-2.5 truncate">
                  {data.skills.plans.map((p) => p.activity_name).join(" • ") || "Assign weekly skills"}
                </div>
              </div>
            </Link>

            {/* 03 Diet & Fitness */}
            <Link
              href="/fitness"
              className="jb-reveal jb-delay-3 jb-photo-card h-72 flex flex-col justify-between p-5 group"
            >
              <CrossfadeImage images={DOMAIN_IMAGES.gym} intervalMs={2800} startDelayMs={1500} showDots />
              <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-[#000000]/92 via-[#000000]/40 to-[#000000]/20" />
              <div className="relative z-10 flex items-center justify-between text-[#F5F4F4]/90">
                <span className="jb-index">03 / FITNESS &amp; DIET</span>
                <span className="w-8 h-8 rounded-full bg-[#F5F4F4]/15 backdrop-blur border border-[#F5F4F4]/30 flex items-center justify-center group-hover:bg-[#F5F4F4] group-hover:text-[#000000] transition-colors">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <div className="relative z-10 text-[#F5F4F4]">
                <div className="font-display text-3xl font-semibold tracking-tight">
                  {data.fitness.today.protein_g}g{" "}
                  <span className="text-base font-normal text-[#D1D0D0]">
                    / {data.fitness.today.protein_target_g}g
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#D1D0D0] mt-0.5">
                  <Flame className="w-3.5 h-3.5" />
                  {data.fitness.workoutStreak}-day workout streak
                </div>
                <div className="h-1 bg-[#F5F4F4]/25 rounded-full mt-3 overflow-hidden">
                  <div
                    className="h-full bg-[#F5F4F4] rounded-full transition-all duration-700"
                    style={{ width: `${proteinPct}%` }}
                  />
                </div>
              </div>
            </Link>
          </section>

          {/* Craft & Discipline Visual Strip (4 Uploaded Assets) */}
          <section className="jb-reveal jb-delay-3 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#000000]">
                Active Craft &amp; <span className="italic font-normal text-[#5C4E4E]">Disciplines</span>
              </h2>
              <Link href="/skills" className="jb-link-underline text-xs font-medium text-[#5C4E4E] hover:text-[#000000]">
                Open Skill Board →
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {GALLERY_TILES.map((tile) => (
                <Link
                  key={tile.label}
                  href={tile.href}
                  className="jb-photo-card h-44 flex flex-col justify-between p-4 group"
                >
                  <CrossfadeImage
                    images={tile.images}
                    intervalMs={2800}
                    startDelayMs={tile.delay}
                  />
                  <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-[#000000]/85 via-[#000000]/20 to-transparent" />
                  <span className="relative z-10 jb-index text-[#F5F4F4]/80">{tile.idx}</span>
                  <div className="relative z-10 text-[#F5F4F4]">
                    <div className="font-display text-lg font-medium leading-tight">{tile.label}</div>
                    <div className="text-[11px] text-[#D1D0D0]">{tile.sub}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Ledger & Benchmarks */}
          <section className="jb-reveal jb-delay-4 grid lg:grid-cols-3 gap-4">
            <div className="card p-5 lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-xl text-[#000000]">
                  Recent Expenses <span className="italic font-normal text-[#5C4E4E]">(Single Ledger)</span>
                </h2>
                <Link href="/finance" className="jb-link-underline text-xs font-medium text-[#5C4E4E] hover:text-[#000000]">
                  View ledger →
                </Link>
              </div>
              <div className="divide-y divide-[#988686]/30">
                {data.finance.recentExpenses.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#5C4E4E]">
                    No expenses logged yet this month. Click <strong>Quick Add</strong> to record your first entry.
                  </p>
                ) : (
                  data.finance.recentExpenses.map((e) => (
                  <div key={e.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full shrink-0 bg-[#5C4E4E]" />
                        <span className="text-sm font-medium text-[#000000] truncate">
                          {e.note || e.category_name}
                        </span>
                        {e.source_branch !== "manual" && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#988686]/25 text-[#5C4E4E] border border-[#988686]/50">
                            {e.source_branch === "skill_board" ? "Skill Board" : "Diet & Fitness"}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#5C4E4E] pl-4">
                        {e.category_name} • {e.date}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold text-[#000000]">{formatINR(e.amount_inr)}</div>
                      <div className="text-[10px]">
                        {e.proof_status === "verified" ? (
                          <span className="text-[#000000] inline-flex items-center gap-0.5">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        ) : e.proof_status === "pending" ? (
                          <span className="text-[#5C4E4E] font-medium inline-flex items-center gap-0.5">
                            <AlertCircle className="w-3 h-3" /> Proof needed
                          </span>
                        ) : (
                          <span className="text-[#988686]">Optional</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
                )}
              </div>
            </div>

            <div className="space-y-4">
              {/* Nutrition Snapshot with Diet Photo Crossfade */}
              <Link href="/fitness" className="jb-photo-card h-36 flex flex-col justify-end p-4 block group">
                <CrossfadeImage images={DOMAIN_IMAGES.diet} intervalMs={2600} startDelayMs={400} showDots />
                <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-[#000000]/90 via-[#000000]/40 to-transparent" />
                <div className="relative z-10 text-[#F5F4F4]">
                  <div className="jb-index text-[#D1D0D0]">NUTRITION • LAST 7D</div>
                  <div className="font-display text-xl font-medium">
                    {data.fitness.proteinHitsLast7}/7 protein targets hit
                  </div>
                </div>
              </Link>

              {/* Petrol Spotlight */}
              <div className="card p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#5C4E4E] flex items-center gap-1.5">
                    <Fuel className="w-3.5 h-3.5 text-[#000000]" />
                    Petrol Benchmark
                  </span>
                  <span className="text-xs font-medium text-[#5C4E4E]">
                    vs {formatINR(data.finance.petrolPrev)} last mo
                  </span>
                </div>
                <div className="text-xl font-bold text-[#000000]">
                  {formatINR(data.finance.petrolSpent)}{" "}
                  <span className="text-xs font-normal text-[#988686]">
                    / {formatINR(data.finance.petrolLimit)}
                  </span>
                </div>
                <div className="h-2 bg-[#D1D0D0] rounded-full mt-2.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.min(100, petrolPct)}%`,
                      backgroundColor: petrolPct > 100 ? "#000000" : "#5C4E4E",
                    }}
                  />
                </div>
              </div>

              {/* Action Checklist */}
              <div className="card p-5 space-y-2.5">
                <h2 className="font-display text-base font-semibold text-[#000000]">Action Nudges</h2>
                {data.finance.pendingProofs > 0 && (
                  <Link
                    href="/finance"
                    className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[#988686]/25 text-[#000000] border border-[#988686]/60 hover:bg-[#988686]/35"
                  >
                    <span>{data.finance.pendingProofs} payments need screenshot proof</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                )}
                <Link
                  href="/review"
                  className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[#ECEBEB] text-[#5C4E4E] border border-[#988686]/50 hover:bg-[#E2E0E0] hover:text-[#000000]"
                >
                  <span className="flex items-center gap-1.5">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    {data.hasReviewForCurrentWeek
                      ? "Weekly review completed"
                      : "Do your 5-min Sunday Review"}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
                <div className="text-xs text-[#5C4E4E] pt-1">
                  Net Savings this month:{" "}
                  <strong className="text-[#000000]">
                    {formatINR(data.finance.netSavings)}
                  </strong>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
