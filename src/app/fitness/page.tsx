"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import {
  Dumbbell,
  Flame,
  Droplets,
  Moon,
  Scale,
  CheckCircle2,
  Wallet,
} from "lucide-react";
import { MonthPicker } from "@/components/MonthPicker";
import { CrossfadeImage } from "@/components/CrossfadeImage";
import { DOMAIN_IMAGES } from "@/lib/domainImages";
import { formatINR, formatShortDate, getMonthKey, getTodayISO } from "@/lib/dates";
import type {
  Activity,
  DailyHealthLog,
  Expense,
  MonthlyFitness,
  ProteinPreset,
} from "@/lib/types";

interface FitnessData {
  date: string;
  month: string;
  today: DailyHealthLog;
  monthlyFitness: MonthlyFitness;
  presets: ProteinPreset[];
  fitnessActivities: Activity[];
  history: DailyHealthLog[];
  expenses: Expense[];
  totalSpend: number;
  workoutStreak: number;
  proteinStreak: number;
}

export default function FitnessPage() {
  const [month, setMonth] = useState(getMonthKey());
  const [data, setData] = useState<FitnessData | null>(null);
  const [customGrams, setCustomGrams] = useState("");
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expAmount, setExpAmount] = useState("");
  const [expNote, setExpNote] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/fitness?month=${month}&date=${getTodayISO()}`);
    const json = await res.json();
    setData(json);
  }, [month]);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("sky-upgrade:refresh", handler);
    return () => window.removeEventListener("sky-upgrade:refresh", handler);
  }, [load]);

  async function addProtein(grams: number) {
    if (!grams) return;
    await fetch("/api/fitness", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "add_protein", date: getTodayISO(), grams }),
    });
    setCustomGrams("");
    load();
  }

  async function updateDaily(patch: Partial<DailyHealthLog>) {
    await fetch("/api/fitness", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "daily", date: getTodayISO(), ...patch }),
    });
    load();
  }

  async function updateMonthly(patch: Partial<MonthlyFitness>) {
    await fetch("/api/fitness", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "monthly", month_key: month, ...patch }),
    });
    load();
  }

  async function submitDietExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!expAmount) return;
    await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "expense",
        amount_inr: Number(expAmount),
        category_id: "cat_diet",
        date: getTodayISO(),
        payment_mode: "upi",
        note: expNote || "Protein / Diet purchase",
        source_branch: "diet_fitness",
        linked_label: "Protein Goal",
      }),
    });
    setExpAmount("");
    setExpNote("");
    setShowExpenseModal(false);
    window.dispatchEvent(new CustomEvent("sky-upgrade:refresh"));
    load();
  }

  if (!data) {
    return <div className="card p-10 text-center text-sm text-[#5C4E4E]">Loading Diet &amp; Fitness...</div>;
  }

  const pct = Math.min(
    100,
    Math.round((data.today.protein_g / Math.max(1, data.today.protein_target_g)) * 100)
  );
  const chartData = data.history.map((h) => ({
    label: formatShortDate(h.date),
    protein: h.protein_g,
  }));

  return (
    <div className="space-y-6">
      {/* Editorial Split Hero Banner */}
      <div className="jb-reveal jb-photo-card p-6 sm:p-8 min-h-[190px] flex flex-col justify-end">
        <div className="absolute inset-0 z-0 grid grid-cols-2 pointer-events-none">
          <div className="relative h-full overflow-hidden">
            <CrossfadeImage images={DOMAIN_IMAGES.diet} intervalMs={2600} startDelayMs={0} />
          </div>
          <div className="relative h-full overflow-hidden">
            <CrossfadeImage images={DOMAIN_IMAGES.gym} intervalMs={2600} startDelayMs={1100} />
          </div>
        </div>
        <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-[#000000]/92 via-[#000000]/55 to-[#000000]/25" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="text-[#F5F4F4]">
            <div className="jb-index text-[#D1D0D0] mb-1">03 / FUEL &amp; CONDITIONING</div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight flex items-center gap-2.5">
              <Dumbbell className="w-6 h-6 text-[#D1D0D0]" />
              Diet <span className="italic font-normal text-[#D1D0D0]">&amp; Fitness</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#D1D0D0] mt-1">
              Daily protein target, streaks, shared fitness focus &amp; auto-routed diet budget.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <MonthPicker month={month} onChange={setMonth} />
            <button onClick={() => setShowExpenseModal(true)} className="btn-primary border-[#F5F4F4]/40">
              <Wallet className="w-4 h-4" /> Log Diet ₹
            </button>
          </div>
        </div>
      </div>

      {/* Top Row: Protein Hero + Monthly Fitness Focus */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#5C4E4E]">
                Today&apos;s Protein Goal
              </div>
              <div className="text-3xl font-bold mt-1 text-[#000000]">
                {data.today.protein_g}g{" "}
                <span className="text-base font-normal text-[#988686]">
                  / {data.today.protein_target_g}g ({pct}%)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-center px-3 py-1.5 rounded-lg bg-[#ECEBEB] border border-[#988686]/60">
                <div className="text-sm font-bold text-[#000000] flex items-center gap-1 justify-center">
                  <Flame className="w-3.5 h-3.5 text-[#5C4E4E]" /> {data.workoutStreak}d
                </div>
                <div className="text-[10px] text-[#5C4E4E]">Workout streak</div>
              </div>
              <div className="text-center px-3 py-1.5 rounded-lg bg-[#5C4E4E] text-[#F5F4F4]">
                <div className="text-sm font-bold">{data.proteinStreak}d</div>
                <div className="text-[10px] opacity-85">Protein streak</div>
              </div>
            </div>
          </div>

          <div className="h-3 bg-[#D1D0D0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#5C4E4E] rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* One-tap presets */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {data.presets.map((p) => (
              <button
                key={p.id}
                onClick={() => addProtein(p.protein_g)}
                className="border border-[#988686]/60 bg-white hover:border-[#000000] hover:bg-[#ECEBEB] rounded-xl p-2.5 text-left transition-colors cursor-pointer"
              >
                <div className="text-sm font-bold text-[#000000]">+{p.protein_g}g</div>
                <div className="text-[11px] text-[#5C4E4E]">{p.label}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="number"
              className="input max-w-[160px]"
              placeholder="Custom grams"
              value={customGrams}
              onChange={(e) => setCustomGrams(e.target.value)}
            />
            <button onClick={() => addProtein(Number(customGrams))} className="btn-secondary">
              Add Grams
            </button>
            <button
              onClick={() => updateDaily({ workout_done: data.today.workout_done ? 0 : 1 })}
              className={`ml-auto px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                data.today.workout_done
                  ? "bg-[#000000] text-[#F5F4F4] border-[#000000]"
                  : "bg-white text-[#5C4E4E] border-[#988686] hover:bg-[#ECEBEB] hover:text-[#000000]"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {data.today.workout_done ? "Workout Done" : "Mark Workout Done"}
            </button>
          </div>
        </div>

        {/* Monthly Fitness Focus (Synced with Skill Board) */}
        <div className="card p-5 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#000000]">Monthly Fitness Focus</h2>
            <p className="text-xs text-[#5C4E4E]">
              Uses shared Skill Board activities — no duplicate setup.
            </p>
          </div>
          <div>
            <label className="label">Primary Activity</label>
            <select
              className="input"
              value={data.monthlyFitness.primary_activity_id || ""}
              onChange={(e) => updateMonthly({ primary_activity_id: e.target.value || null })}
            >
              <option value="">Select activity...</option>
              {data.fitnessActivities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="p-3 rounded-xl bg-[#ECEBEB] border border-[#988686]/60 space-y-1">
            <div className="text-xs font-semibold text-[#5C4E4E]">
              Routed Diet &amp; Fitness Spend
            </div>
            <div className="text-xl font-bold text-[#000000]">
              {formatINR(data.totalSpend)}{" "}
              <span className="text-xs font-normal text-[#988686]">
                / {formatINR(data.monthlyFitness.budget_limit_inr)}
              </span>
            </div>
            <div className="text-[11px] text-[#5C4E4E]">
              Synced live with Finance ({data.expenses.length} entries)
            </div>
          </div>
        </div>
      </div>

      {/* Lightweight Daily Health Strip */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Droplets className="w-5 h-5 text-[#5C4E4E]" />
            <div>
              <div className="text-xs text-[#5C4E4E]">Water Intake</div>
              <div className="text-lg font-bold text-[#000000]">{data.today.water_liters} L</div>
            </div>
          </div>
          <button
            onClick={() => updateDaily({ water_liters: Number((data.today.water_liters + 0.5).toFixed(1)) })}
            className="btn-secondary py-1 px-2.5 text-xs"
          >
            +0.5L
          </button>
        </div>
        <div className="card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Moon className="w-5 h-5 text-[#5C4E4E]" />
            <div>
              <div className="text-xs text-[#5C4E4E]">Sleep Last Night</div>
              <div className="text-lg font-bold text-[#000000]">{data.today.sleep_hours} hrs</div>
            </div>
          </div>
          <input
            type="number"
            step="0.5"
            className="input w-20"
            defaultValue={data.today.sleep_hours}
            onBlur={(e) => updateDaily({ sleep_hours: Number(e.target.value) })}
          />
        </div>
        <div className="card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-[#5C4E4E]" />
            <div>
              <div className="text-xs text-[#5C4E4E]">Body Weight</div>
              <div className="text-lg font-bold text-[#000000]">
                {data.today.weight_kg ? `${data.today.weight_kg} kg` : "—"}
              </div>
            </div>
          </div>
          <input
            type="number"
            step="0.1"
            className="input w-20"
            placeholder="kg"
            defaultValue={data.today.weight_kg ?? ""}
            onBlur={(e) =>
              updateDaily({ weight_kg: e.target.value ? Number(e.target.value) : null })
            }
          />
        </div>
      </div>

      {/* 14-day Protein Trend Chart */}
      <div className="card p-5">
        <h2 className="font-display text-lg font-semibold text-[#000000] mb-3">
          Recent Protein Consistency (g/day)
        </h2>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#988686" strokeOpacity={0.35} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5C4E4E" }} />
              <YAxis tick={{ fontSize: 11, fill: "#5C4E4E" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  borderColor: "#988686",
                  backgroundColor: "#F5F4F4",
                  color: "#000000",
                  fontSize: 12,
                }}
              />
              <ReferenceLine
                y={data.today.protein_target_g}
                stroke="#000000"
                strokeDasharray="4 4"
                label={{ value: `Goal ${data.today.protein_target_g}g`, fill: "#000000", fontSize: 11 }}
              />
              <Bar dataKey="protein" fill="#5C4E4E" radius={[6, 6, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Log Diet Expense Modal */}
      {showExpenseModal && (
        <div
          className="fixed inset-0 z-50 bg-[#000000]/60 flex items-center justify-center p-4"
          onClick={() => setShowExpenseModal(false)}
        >
          <form
            onSubmit={submitDietExpense}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F4F4] border border-[#988686]/60 rounded-2xl max-w-sm w-full p-5 space-y-3.5 shadow-xl"
          >
            <h3 className="font-display text-lg font-semibold text-[#000000]">Route Diet Expense to Finance</h3>
            <p className="text-xs text-[#5C4E4E]">
              Automatically logged under <strong>Diet &amp; Supplements</strong> with a{" "}
              <strong>Diet &amp; Fitness</strong> badge.
            </p>
            <div>
              <label className="label">Amount (₹)</label>
              <input
                type="number"
                required
                min="1"
                className="input"
                placeholder="2400"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Note</label>
              <input
                type="text"
                className="input"
                placeholder="Whey protein / eggs / chicken"
                value={expNote}
                onChange={(e) => setExpNote(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Route to Finance
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
