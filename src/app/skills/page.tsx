"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarRange,
  Plus,
  Dumbbell,
  BookOpen,
  Sparkles,
  Wallet,
  Trash2,
} from "lucide-react";
import { MonthPicker } from "@/components/MonthPicker";
import { CrossfadeImage } from "@/components/CrossfadeImage";
import { DOMAIN_IMAGES } from "@/lib/domainImages";
import { formatINR, getMonthKey, getTodayISO } from "@/lib/dates";
import type { Activity, CalendarWeek, Expense, WeeklyPlan } from "@/lib/types";

interface SkillsData {
  month: string;
  weeks: CalendarWeek[];
  activities: Activity[];
  plans: WeeklyPlan[];
  skillExpenses: Expense[];
}

export default function SkillsPage() {
  const [month, setMonth] = useState(getMonthKey());
  const [data, setData] = useState<SkillsData | null>(null);
  const [assignWeek, setAssignWeek] = useState<number | null>(null);
  const [assignActivityId, setAssignActivityId] = useState("");
  const [assignSessions, setAssignSessions] = useState("3");
  const [showNewActivity, setShowNewActivity] = useState(false);

  // New Activity form
  const [actName, setActName] = useState("");
  const [actKind, setActKind] = useState<"study" | "new_skill">("new_skill");
  const [actIsFitness, setActIsFitness] = useState(true);

  // Expense routing modal
  const [expensePlan, setExpensePlan] = useState<WeeklyPlan | null>(null);
  const [expAmount, setExpAmount] = useState("");
  const [expNote, setExpNote] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/skills?month=${month}`);
    const json = await res.json();
    setData(json);
  }, [month]);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("sky-upgrade:refresh", handler);
    return () => window.removeEventListener("sky-upgrade:refresh", handler);
  }, [load]);

  async function incrementSession(plan: WeeklyPlan, delta: number) {
    await fetch(`/api/skills/${plan.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        completed_sessions: Math.max(0, plan.completed_sessions + delta),
      }),
    });
    load();
  }

  async function updateReflection(plan: WeeklyPlan, reflection_note: string) {
    await fetch(`/api/skills/${plan.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reflection_note }),
    });
  }

  async function deletePlan(id: string) {
    await fetch(`/api/skills/${id}`, { method: "DELETE" });
    load();
  }

  async function submitAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!assignWeek || !assignActivityId) return;
    await fetch("/api/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "plan",
        month_key: month,
        week_number: assignWeek,
        activity_id: assignActivityId,
        target_sessions: Number(assignSessions || 3),
        target_hours: Number(assignSessions || 3),
      }),
    });
    setAssignWeek(null);
    load();
  }

  async function submitNewActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!actName.trim()) return;
    await fetch("/api/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "activity",
        name: actName.trim(),
        kind: actKind,
        is_fitness: actKind === "new_skill" ? actIsFitness : false,
        in_backlog: true,
        color: actKind === "study" ? "#000000" : "#5C4E4E",
      }),
    });
    setActName("");
    setShowNewActivity(false);
    load();
  }

  async function submitSkillExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!expensePlan || !expAmount) return;
    await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "expense",
        amount_inr: Number(expAmount),
        category_id: "cat_skills",
        date: getTodayISO(),
        payment_mode: "upi",
        note: expNote || `${expensePlan.activity_name} fee/gear`,
        source_branch: "skill_board",
        linked_entity_id: expensePlan.activity_id,
        linked_label: expensePlan.activity_name,
      }),
    });
    setExpensePlan(null);
    setExpAmount("");
    setExpNote("");
    window.dispatchEvent(new CustomEvent("sky-upgrade:refresh"));
    load();
  }

  if (!data) {
    return <div className="card p-10 text-center text-sm text-[#5C4E4E]">Loading Skill Board...</div>;
  }

  const totalSkillSpend = data.skillExpenses.reduce((s, e) => s + e.amount_inr, 0);
  const backlog = data.activities.filter((a) => a.in_backlog === 1);

  return (
    <div className="space-y-6">
      {/* Editorial Split Hero Banner */}
      <div className="jb-reveal jb-photo-card p-6 sm:p-8 min-h-[190px] flex flex-col justify-end">
        <div className="absolute inset-0 z-0 grid grid-cols-4 pointer-events-none">
          <div className="relative h-full overflow-hidden">
            <CrossfadeImage images={DOMAIN_IMAGES.study} intervalMs={2700} startDelayMs={0} />
          </div>
          <div className="relative h-full overflow-hidden">
            <CrossfadeImage images={DOMAIN_IMAGES.swimming} intervalMs={2700} startDelayMs={650} />
          </div>
          <div className="relative h-full overflow-hidden">
            <CrossfadeImage images={DOMAIN_IMAGES.badminton} intervalMs={2700} startDelayMs={1300} />
          </div>
          <div className="relative h-full overflow-hidden">
            <CrossfadeImage images={DOMAIN_IMAGES.chess} intervalMs={2700} startDelayMs={1950} />
          </div>
        </div>
        <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-[#000000]/92 via-[#000000]/55 to-[#000000]/25" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="text-[#F5F4F4]">
            <div className="jb-index text-[#D1D0D0] mb-1">02 / CRAFT &amp; DISCIPLINE</div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight flex items-center gap-2.5">
              <CalendarRange className="w-6 h-6 text-[#D1D0D0]" />
              Skill Board <span className="italic font-normal text-[#D1D0D0]">(Weekly)</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#D1D0D0] mt-1">
              Real calendar weeks ({data.weeks.length} weeks this month) • Fitness-tagged skills sync with Diet &amp; Fitness.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <MonthPicker month={month} onChange={setMonth} />
            <button onClick={() => setShowNewActivity(true)} className="btn-primary border-[#F5F4F4]/40">
              <Plus className="w-4 h-4" /> New Activity
            </button>
          </div>
        </div>
      </div>

      {/* Routed Expense Banner */}
      <div className="card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-[#ECEBEB] border-[#988686]/70">
        <div className="text-xs text-[#000000]">
          <strong>Auto-Routed to Finance (Sports &amp; Skills):</strong>{" "}
          {formatINR(totalSkillSpend)} logged across {data.skillExpenses.length} entries this month.
        </div>
        <div className="text-[11px] text-[#5C4E4E]">
          Use <strong>Log ₹</strong> on any skill card below to route fees straight to Finance.
        </div>
      </div>

      {/* Real Calendar Week Columns */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.weeks.map((week) => {
          const weekPlans = data.plans.filter((p) => p.week_number === week.weekNumber);
          const studyPlans = weekPlans.filter((p) => p.activity_kind === "study");
          const skillPlans = weekPlans.filter((p) => p.activity_kind === "new_skill");

          return (
            <div key={week.weekKey} className="card p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[#988686]/35 pb-2.5">
                <div>
                  <div className="font-display text-base font-semibold text-[#000000]">Week {week.weekNumber}</div>
                  <div className="text-[11px] text-[#5C4E4E]">{week.label}</div>
                </div>
                <button
                  onClick={() => {
                    setAssignWeek(week.weekNumber);
                    setAssignActivityId(data.activities[0]?.id ?? "");
                  }}
                  className="text-xs font-medium text-[#000000] hover:bg-[#988686]/25 px-2 py-1 rounded-md cursor-pointer"
                >
                  + Assign
                </button>
              </div>

              {/* Studying Section */}
              <div className="space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#000000] flex items-center gap-1">
                  <BookOpen className="w-3 h-3" /> Studying
                </div>
                {studyPlans.length === 0 ? (
                  <p className="text-[11px] text-[#988686] italic">No study block</p>
                ) : (
                  studyPlans.map((p) => (
                    <PlanCard
                      key={p.id}
                      plan={p}
                      onIncrement={(d) => incrementSession(p, d)}
                      onReflection={(val) => updateReflection(p, val)}
                      onLogExpense={() => setExpensePlan(p)}
                      onDelete={() => deletePlan(p.id)}
                    />
                  ))
                )}
              </div>

              {/* New Skill Section */}
              <div className="space-y-2 pt-1">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5C4E4E] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> New Skill
                </div>
                {skillPlans.length === 0 ? (
                  <p className="text-[11px] text-[#988686] italic">No new skill</p>
                ) : (
                  skillPlans.map((p) => (
                    <PlanCard
                      key={p.id}
                      plan={p}
                      onIncrement={(d) => incrementSession(p, d)}
                      onReflection={(val) => updateReflection(p, val)}
                      onLogExpense={() => setExpensePlan(p)}
                      onDelete={() => deletePlan(p.id)}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Skill Backlog */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#000000]">Skill Backlog</h2>
            <p className="text-xs text-[#5C4E4E]">
              Queue future skills here to keep active weeks focused (1–2 skills max).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {backlog.length === 0 ? (
            <span className="text-xs text-[#988686]">All activities are active this month.</span>
          ) : (
            backlog.map((a) => (
              <div
                key={a.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#ECEBEB] border border-[#988686]/50 text-xs font-medium text-[#000000]"
              >
                <span className="w-2 h-2 rounded-full bg-[#5C4E4E]" />
                {a.name}
                {a.is_fitness === 1 && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[#5C4E4E]">
                    <Dumbbell className="w-3 h-3" /> Fitness
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Assign Modal */}
      {assignWeek !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#000000]/60 flex items-center justify-center p-4"
          onClick={() => setAssignWeek(null)}
        >
          <form
            onSubmit={submitAssign}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F4F4] border border-[#988686]/60 rounded-2xl max-w-sm w-full p-5 space-y-3.5 shadow-xl"
          >
            <h3 className="font-display text-lg font-semibold text-[#000000]">Assign Activity — Week {assignWeek}</h3>
            <div>
              <label className="label">Activity</label>
              <select
                className="input"
                value={assignActivityId}
                onChange={(e) => setAssignActivityId(e.target.value)}
              >
                {data.activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.kind === "study" ? "Study" : "New Skill"}
                    {a.is_fitness ? " • Fitness" : ""})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Target Sessions</label>
              <input
                type="number"
                min="1"
                max="14"
                className="input"
                value={assignSessions}
                onChange={(e) => setAssignSessions(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAssignWeek(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Assign
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Activity Modal */}
      {showNewActivity && (
        <div
          className="fixed inset-0 z-50 bg-[#000000]/60 flex items-center justify-center p-4"
          onClick={() => setShowNewActivity(false)}
        >
          <form
            onSubmit={submitNewActivity}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F4F4] border border-[#988686]/60 rounded-2xl max-w-sm w-full p-5 space-y-3.5 shadow-xl"
          >
            <h3 className="font-display text-lg font-semibold text-[#000000]">Add Study / Skill Activity</h3>
            <div>
              <label className="label">Name</label>
              <input
                type="text"
                required
                className="input"
                placeholder="e.g., Guitar, Table Tennis, SQL"
                value={actName}
                onChange={(e) => setActName(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Section</label>
              <select
                className="input"
                value={actKind}
                onChange={(e) => setActKind(e.target.value as "study" | "new_skill")}
              >
                <option value="new_skill">New Skill</option>
                <option value="study">Studying</option>
              </select>
            </div>
            {actKind === "new_skill" && (
              <label className="flex items-center gap-2 text-xs text-[#5C4E4E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={actIsFitness}
                  onChange={(e) => setActIsFitness(e.target.checked)}
                />
                Also count as Fitness (shares with Diet &amp; Fitness tab)
              </label>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewActivity(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Add to Backlog
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Routed Expense Modal */}
      {expensePlan && (
        <div
          className="fixed inset-0 z-50 bg-[#000000]/60 flex items-center justify-center p-4"
          onClick={() => setExpensePlan(null)}
        >
          <form
            onSubmit={submitSkillExpense}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F4F4] border border-[#988686]/60 rounded-2xl max-w-sm w-full p-5 space-y-3.5 shadow-xl"
          >
            <h3 className="font-display text-lg font-semibold text-[#000000]">
              Route Expense to Finance — {expensePlan.activity_name}
            </h3>
            <p className="text-xs text-[#5C4E4E]">
              Saves directly into Finance under <strong>Sports &amp; Skills</strong> tagged with{" "}
              <strong>Skill Board</strong>.
            </p>
            <div>
              <label className="label">Amount (₹)</label>
              <input
                type="number"
                required
                min="1"
                className="input"
                placeholder="800"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Note</label>
              <input
                type="text"
                className="input"
                placeholder="Monthly pass / court booking / racket"
                value={expNote}
                onChange={(e) => setExpNote(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setExpensePlan(null)} className="btn-secondary">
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

function PlanCard({
  plan,
  onIncrement,
  onReflection,
  onLogExpense,
  onDelete,
}: {
  plan: WeeklyPlan;
  onIncrement: (delta: number) => void;
  onReflection: (val: string) => void;
  onLogExpense: () => void;
  onDelete: () => void;
}) {
  const [note, setNote] = useState(plan.reflection_note);
  const pct = Math.min(100, Math.round((plan.completed_sessions / Math.max(1, plan.target_sessions)) * 100));

  return (
    <div className="rounded-xl border border-[#988686]/50 bg-[#ECEBEB]/70 p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-[#000000] flex items-center gap-1.5">
            {plan.activity_name}
            {plan.activity_is_fitness === 1 && (
              <Dumbbell className="w-3 h-3 text-[#5C4E4E]" />
            )}
          </div>
          <span
            className={`inline-block mt-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded ${
              plan.status === "completed"
                ? "bg-[#000000] text-[#F5F4F4]"
                : plan.status === "in_progress"
                ? "bg-[#5C4E4E] text-[#F5F4F4]"
                : "bg-[#D1D0D0] text-[#5C4E4E]"
            }`}
          >
            {plan.status.replace("_", " ")}
          </span>
        </div>
        <button
          onClick={onDelete}
          className="text-[#988686] hover:text-[#000000] cursor-pointer"
          aria-label="Remove plan"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-[#5C4E4E]">
          {plan.completed_sessions}/{plan.target_sessions} sessions
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onIncrement(-1)}
            className="w-6 h-6 rounded bg-white border border-[#988686]/60 hover:bg-[#D1D0D0] font-semibold text-[#000000] cursor-pointer"
          >
            -
          </button>
          <button
            onClick={() => onIncrement(1)}
            className="w-6 h-6 rounded bg-[#000000] text-[#F5F4F4] hover:bg-[#5C4E4E] font-semibold cursor-pointer"
          >
            +
          </button>
        </div>
      </div>
      <div className="h-1.5 bg-[#D1D0D0] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${pct}%`,
            backgroundColor: plan.status === "completed" ? "#000000" : "#5C4E4E",
          }}
        />
      </div>

      <input
        type="text"
        className="w-full text-[11px] bg-white border border-[#988686]/50 rounded-md px-2 py-1 outline-none focus:border-[#5C4E4E]"
        placeholder="1-line reflection..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => onReflection(note)}
      />

      <button
        type="button"
        onClick={onLogExpense}
        className="w-full text-[11px] font-medium text-[#000000] hover:bg-[#988686]/25 border border-[#988686]/70 bg-white rounded-md py-1 flex items-center justify-center gap-1 cursor-pointer"
      >
        <Wallet className="w-3 h-3" /> Log ₹ to Finance
      </button>
    </div>
  );
}
