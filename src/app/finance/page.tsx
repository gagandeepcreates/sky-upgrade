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
  Upload,
  CheckCircle2,
  AlertCircle,
  Eye,
  Trash2,
  Plus,
  Filter,
  Wallet,
} from "lucide-react";
import { MonthPicker } from "@/components/MonthPicker";
import { ImageModal } from "@/components/ImageModal";
import { CrossfadeImage } from "@/components/CrossfadeImage";
import { DOMAIN_IMAGES } from "@/lib/domainImages";
import { formatINR, getMonthKey, getTodayISO } from "@/lib/dates";
import type { BudgetCategory, Expense, IncomeEntry } from "@/lib/types";

interface FinanceData {
  month: string;
  categories: BudgetCategory[];
  expenses: Expense[];
  income: IncomeEntry[];
  settings: { proof_threshold_inr: number };
  momSeries: Array<Record<string, string | number>>;
  summary: {
    totalSpent: number;
    totalIncome: number;
    netSavings: number;
    fixedSpent: number;
    variableSpent: number;
    pendingProofs: number;
  };
}

export default function FinancePage() {
  const [month, setMonth] = useState(getMonthKey());
  const [data, setData] = useState<FinanceData | null>(null);
  const [chartCatId, setChartCatId] = useState<string>("cat_petrol");
  const [filterMissingProof, setFilterMissingProof] = useState(false);
  const [filterCatId, setFilterCatId] = useState<string>("all");
  const [previewImg, setPreviewImg] = useState<{ src: string; title: string } | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddIncome, setShowAddIncome] = useState(false);

  // Add Expense state
  const [amount, setAmount] = useState("");
  const [catId, setCatId] = useState("cat_petrol");
  const [date, setDate] = useState(getTodayISO());
  const [paymentMode, setPaymentMode] = useState("upi");
  const [note, setNote] = useState("");
  const [proofPath, setProofPath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Add Income state
  const [incAmount, setIncAmount] = useState("");
  const [incSource, setIncSource] = useState("Monthly Salary");

  const load = useCallback(async () => {
    const res = await fetch(`/api/finance?month=${month}`);
    const json = await res.json();
    setData(json);
  }, [month]);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("sky-upgrade:refresh", handler);
    return () => window.removeEventListener("sky-upgrade:refresh", handler);
  }, [load]);

  async function uploadFile(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "payments");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const d = await res.json();
    return d.path ?? null;
  }

  async function handleNewProof(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try {
      const p = await uploadFile(f);
      if (p) setProofPath(p);
    } finally {
      setUploading(false);
    }
  }

  async function handleAttachProofToRow(expenseId: string, file: File) {
    const p = await uploadFile(file);
    if (!p) return;
    await fetch(`/api/finance/${expenseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proof_image_path: p }),
    });
    load();
  }

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!amount) return;
    await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "expense",
        amount_inr: Number(amount),
        category_id: catId,
        date,
        payment_mode: paymentMode,
        note,
        proof_image_path: proofPath,
      }),
    });
    setAmount("");
    setNote("");
    setProofPath(null);
    setShowAddExpense(false);
    load();
  }

  async function submitIncome(e: React.FormEvent) {
    e.preventDefault();
    if (!incAmount) return;
    await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "income",
        amount_inr: Number(incAmount),
        source: incSource,
        date: getTodayISO(),
      }),
    });
    setIncAmount("");
    setShowAddIncome(false);
    load();
  }

  async function deleteExpense(id: string) {
    await fetch(`/api/finance/${id}`, { method: "DELETE" });
    load();
  }

  if (!data) {
    return <div className="card p-10 text-center text-sm text-[#5C4E4E]">Loading Finance...</div>;
  }

  const spentByCat = new Map<string, number>();
  for (const e of data.expenses) {
    spentByCat.set(e.category_id, (spentByCat.get(e.category_id) ?? 0) + e.amount_inr);
  }

  const activeChartCat =
    chartCatId === "total"
      ? null
      : data.categories.find((c) => c.id === chartCatId) ?? data.categories[0];

  const chartData = data.momSeries.map((row) => ({
    label: row.label,
    value: Number(activeChartCat ? row[activeChartCat.id] ?? 0 : row.total ?? 0),
  }));

  const filteredExpenses = data.expenses.filter((e) => {
    if (filterMissingProof && e.proof_status !== "pending") return false;
    if (filterCatId !== "all" && e.category_id !== filterCatId) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Editorial Photographic Hero Banner */}
      <div className="jb-reveal jb-photo-card p-6 sm:p-8 min-h-[190px] flex flex-col justify-between gap-4 group">
        <CrossfadeImage images={DOMAIN_IMAGES.finance} intervalMs={2600} showDots />
        <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-r from-[#000000]/90 via-[#000000]/65 to-[#000000]/35" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="text-[#F5F4F4]">
            <div className="jb-index text-[#D1D0D0] mb-1">01 / CAPITAL &amp; BUDGETS</div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight flex items-center gap-2.5">
              <Wallet className="w-6 h-6 text-[#D1D0D0]" />
              Finance <span className="italic font-normal text-[#D1D0D0]">&amp; Ledger</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#D1D0D0] mt-1.5 max-w-xl">
              Proof required for payments ≥ {formatINR(data.settings.proof_threshold_inr)} •
              Auto-routed expenses from Skill Board &amp; Diet/Fitness appear here.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <MonthPicker month={month} onChange={setMonth} />
            <button onClick={() => setShowAddIncome(true)} className="btn-secondary">
              + Income
            </button>
            <button onClick={() => setShowAddExpense(true)} className="btn-primary border-[#F5F4F4]/40">
              <Plus className="w-4 h-4" /> Log Expense
            </button>
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="text-xs font-medium text-[#5C4E4E]">Income</div>
          <div className="text-xl font-bold text-[#000000] mt-1">
            {formatINR(data.summary.totalIncome)}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-medium text-[#5C4E4E]">Total Expenses</div>
          <div className="text-xl font-bold text-[#000000] mt-1">
            {formatINR(data.summary.totalSpent)}
          </div>
          <div className="text-[11px] text-[#5C4E4E] mt-0.5">
            Fixed {formatINR(data.summary.fixedSpent)} • Var {formatINR(data.summary.variableSpent)}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-medium text-[#5C4E4E]">Net Savings</div>
          <div className="text-xl font-bold text-[#000000] mt-1">
            {formatINR(data.summary.netSavings)}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-medium text-[#5C4E4E]">Pending Proofs</div>
          <div className="text-xl font-bold text-[#5C4E4E] mt-1">
            {data.summary.pendingProofs}
          </div>
          <button
            onClick={() => setFilterMissingProof((v) => !v)}
            className="text-[11px] text-[#000000] font-medium hover:underline mt-0.5 cursor-pointer"
          >
            {filterMissingProof ? "Show all rows" : "Filter missing"}
          </button>
        </div>
      </div>

      {/* Month-over-Month Comparison Chart */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#000000]">
              Month-over-Month Comparison (4 Months)
            </h2>
            <p className="text-xs text-[#5C4E4E]">
              Compare petrol or any category against its monthly limit.
            </p>
          </div>
          <select
            className="input w-auto min-w-[180px]"
            value={chartCatId}
            onChange={(e) => setChartCatId(e.target.value)}
          >
            <option value="total">All Expenses (Total)</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({formatINR(c.monthly_limit)}/mo)
              </option>
            ))}
          </select>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#988686" strokeOpacity={0.35} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#5C4E4E" }} />
              <YAxis tick={{ fontSize: 12, fill: "#5C4E4E" }} />
              <Tooltip
                formatter={(v: number) => [formatINR(v), activeChartCat?.name ?? "Total"]}
                contentStyle={{
                  borderRadius: 10,
                  borderColor: "#988686",
                  backgroundColor: "#F5F4F4",
                  color: "#000000",
                  fontSize: 12,
                }}
              />
              {activeChartCat && activeChartCat.monthly_limit > 0 && (
                <ReferenceLine
                  y={activeChartCat.monthly_limit}
                  stroke="#000000"
                  strokeDasharray="4 4"
                  label={{
                    value: `Limit ${formatINR(activeChartCat.monthly_limit)}`,
                    fill: "#000000",
                    fontSize: 11,
                    position: "insideTopRight",
                  }}
                />
              )}
              <Bar
                dataKey="value"
                fill="#5C4E4E"
                radius={[8, 8, 0, 0]}
                maxBarSize={64}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Budget Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {data.categories.map((cat) => {
          const spent = spentByCat.get(cat.id) ?? 0;
          const pct = cat.monthly_limit > 0 ? (spent / cat.monthly_limit) * 100 : 0;
          const over = spent > cat.monthly_limit && cat.monthly_limit > 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setChartCatId(cat.id);
                setFilterCatId((prev) => (prev === cat.id ? "all" : cat.id));
              }}
              className={`card p-4 text-left transition-all cursor-pointer ${
                filterCatId === cat.id ? "ring-2 ring-[#000000]" : "hover:border-[#5C4E4E]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold text-[#000000] flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: over ? "#000000" : "#5C4E4E" }}
                  />
                  {cat.name}
                </span>
                <span className="text-[10px] uppercase text-[#988686] font-medium">
                  {cat.kind}
                </span>
              </div>
              <div className="text-lg font-bold text-[#000000]">
                {formatINR(spent)}{" "}
                <span className="text-xs font-normal text-[#988686]">
                  / {formatINR(cat.monthly_limit)}
                </span>
              </div>
              <div className="h-1.5 bg-[#D1D0D0] rounded-full mt-2 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, pct)}%`,
                    backgroundColor: over ? "#000000" : "#5C4E4E",
                  }}
                />
              </div>
              <div className={`text-[11px] mt-1.5 ${over ? "text-[#000000] font-semibold" : "text-[#5C4E4E]"}`}>
                {over
                  ? `Over by ${formatINR(spent - cat.monthly_limit)}`
                  : `${formatINR(Math.max(0, cat.monthly_limit - spent))} remaining`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Expense Ledger */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#988686]/40 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#000000] flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#5C4E4E]" />
            Expense Ledger ({filteredExpenses.length})
          </h2>
          <div className="flex items-center gap-2">
            {filterCatId !== "all" && (
              <button
                onClick={() => setFilterCatId("all")}
                className="text-xs text-[#5C4E4E] hover:text-[#000000] hover:underline cursor-pointer"
              >
                Clear category
              </button>
            )}
            <label className="inline-flex items-center gap-1.5 text-xs text-[#5C4E4E] cursor-pointer">
              <input
                type="checkbox"
                checked={filterMissingProof}
                onChange={(e) => setFilterMissingProof(e.target.checked)}
              />
              Missing proof only
            </label>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#ECEBEB] text-xs text-[#5C4E4E] text-left">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Date</th>
                <th className="px-5 py-2.5 font-semibold">Expense</th>
                <th className="px-5 py-2.5 font-semibold">Category</th>
                <th className="px-5 py-2.5 font-semibold">Source</th>
                <th className="px-5 py-2.5 font-semibold text-right">Amount</th>
                <th className="px-5 py-2.5 font-semibold">Proof</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#988686]/25">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-[#988686] text-xs">
                    No matching expenses for this month.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-[#ECEBEB]/60">
                    <td className="px-5 py-3 text-xs text-[#5C4E4E] whitespace-nowrap">{e.date}</td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-[#000000]">{e.note || e.category_name}</div>
                      <div className="text-[11px] uppercase text-[#988686]">{e.payment_mode}</div>
                    </td>
                    <td className="px-5 py-3 text-xs text-[#5C4E4E] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#5C4E4E]" />
                        {e.category_name}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs">
                      {e.source_branch === "skill_board" ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#988686]/25 text-[#000000] border border-[#988686]/60 font-medium">
                          Skill{e.linked_label ? `: ${e.linked_label}` : ""}
                        </span>
                      ) : e.source_branch === "diet_fitness" ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#5C4E4E]/15 text-[#5C4E4E] border border-[#5C4E4E]/35 font-medium">
                          Diet{e.linked_label ? `: ${e.linked_label}` : ""}
                        </span>
                      ) : (
                        <span className="text-[#988686]">Manual</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-[#000000] whitespace-nowrap">
                      {formatINR(e.amount_inr)}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {e.proof_image_path ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImg({
                              src: e.proof_image_path!,
                              title: `${e.note || e.category_name} — ${formatINR(e.amount_inr)}`,
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#000000] hover:underline cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      ) : (
                        <label className="inline-flex items-center gap-1 text-xs font-medium cursor-pointer">
                          {e.proof_status === "pending" ? (
                            <span className="text-[#5C4E4E] inline-flex items-center gap-1 hover:text-[#000000] hover:underline">
                              <AlertCircle className="w-3.5 h-3.5" /> Attach
                            </span>
                          ) : (
                            <span className="text-[#988686] hover:text-[#000000] inline-flex items-center gap-1">
                              <Upload className="w-3 h-3" /> Add
                            </span>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(ev) => {
                              const file = ev.target.files?.[0];
                              if (file) handleAttachProofToRow(e.id, file);
                            }}
                          />
                        </label>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => deleteExpense(e.id)}
                        className="p-1 text-[#988686] hover:text-[#000000] cursor-pointer"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddExpense && (
        <div
          className="fixed inset-0 z-50 bg-[#000000]/60 flex items-center justify-center p-4"
          onClick={() => setShowAddExpense(false)}
        >
          <form
            onSubmit={submitExpense}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F4F4] border border-[#988686]/60 rounded-2xl max-w-md w-full p-5 space-y-3.5 shadow-xl"
          >
            <h3 className="font-display text-lg font-semibold text-[#000000]">Log Expense</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  className="input"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div>
                <label className="label">Date</label>
                <input
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Category</label>
                <select className="input" value={catId} onChange={(e) => setCatId(e.target.value)}>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Payment Mode</label>
                <select
                  className="input"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                >
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label">Note</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., Shell petrol refill"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <label className="flex items-center justify-center gap-2 border border-dashed border-[#988686] rounded-lg py-3 text-xs text-[#5C4E4E] cursor-pointer hover:bg-[#ECEBEB]">
              <Upload className="w-4 h-4" />
              {uploading
                ? "Uploading..."
                : proofPath
                ? "Screenshot ready ✓"
                : "Upload payment screenshot"}
              <input type="file" accept="image/*" className="hidden" onChange={handleNewProof} />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddExpense(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Income Modal */}
      {showAddIncome && (
        <div
          className="fixed inset-0 z-50 bg-[#000000]/60 flex items-center justify-center p-4"
          onClick={() => setShowAddIncome(false)}
        >
          <form
            onSubmit={submitIncome}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F5F4F4] border border-[#988686]/60 rounded-2xl max-w-sm w-full p-5 space-y-3.5 shadow-xl"
          >
            <h3 className="font-display text-lg font-semibold text-[#000000]">Add Income</h3>
            <div>
              <label className="label">Amount (₹)</label>
              <input
                type="number"
                required
                min="1"
                className="input"
                value={incAmount}
                onChange={(e) => setIncAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Source</label>
              <input
                type="text"
                className="input"
                value={incSource}
                onChange={(e) => setIncSource(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddIncome(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save Income
              </button>
            </div>
          </form>
        </div>
      )}

      <ImageModal
        src={previewImg?.src ?? null}
        title={previewImg?.title}
        onClose={() => setPreviewImg(null)}
      />
    </div>
  );
}
