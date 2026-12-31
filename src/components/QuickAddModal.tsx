"use client";

import React, { useEffect, useState } from "react";
import { X, Upload, CheckCircle2 } from "lucide-react";
import type { BudgetCategory, ProteinPreset } from "@/lib/types";
import { getTodayISO } from "@/lib/dates";

type Tab = "expense" | "protein";

export function QuickAddModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("expense");
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [presets, setPresets] = useState<ProteinPreset[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Expense form
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("cat_petrol");
  const [date, setDate] = useState(getTodayISO());
  const [paymentMode, setPaymentMode] = useState("upi");
  const [note, setNote] = useState("");
  const [proofPath, setProofPath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/finance")
      .then((r) => r.json())
      .then((d) => {
        if (d.categories) setCategories(d.categories);
      })
      .catch(() => {});
    fetch("/api/fitness")
      .then((r) => r.json())
      .then((d) => {
        if (d.presets) setPresets(d.presets);
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const notifyAndClose = (msg: string) => {
    setToast(msg);
    window.dispatchEvent(new CustomEvent("sky-upgrade:refresh"));
    setTimeout(() => {
      setToast(null);
      onClose();
    }, 650);
  };

  async function handleProofUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "payments");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.path) setProofPath(data.path);
    } finally {
      setUploading(false);
    }
  }

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "expense",
          amount_inr: Number(amount),
          category_id: categoryId,
          date,
          payment_mode: paymentMode,
          note,
          proof_image_path: proofPath,
          source_branch: "manual",
        }),
      });
      if (res.ok) {
        setAmount("");
        setNote("");
        setProofPath(null);
        notifyAndClose("Expense logged!");
      }
    } finally {
      setSaving(false);
    }
  }

  async function quickAddProtein(grams: number, label: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/fitness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "add_protein",
          date: getTodayISO(),
          grams,
        }),
      });
      if (res.ok) notifyAndClose(`Added +${grams}g (${label})`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#000000]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#F5F4F4] rounded-2xl max-w-md w-full shadow-2xl border border-[#988686]/70 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#988686]/40">
          <h2 className="font-display text-base font-semibold text-[#000000]">Quick Add</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-[#988686]/25 text-[#5C4E4E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 flex gap-1 border-b border-[#988686]/30">
          {(
            [
              ["expense", "Expense"],
              ["protein", "Protein"],
            ] as Array<[Tab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === id
                  ? "border-[#000000] text-[#000000]"
                  : "border-transparent text-[#5C4E4E] hover:text-[#000000]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {toast ? (
            <div className="py-10 flex flex-col items-center gap-2 text-[#5C4E4E]">
              <CheckCircle2 className="w-8 h-8 text-[#000000]" />
              <p className="text-sm font-medium text-[#000000]">{toast}</p>
            </div>
          ) : tab === "expense" ? (
            <form onSubmit={submitExpense} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Amount (₹)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="input"
                    placeholder="500"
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
                  <select
                    className="input"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    {categories.map((c) => (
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
                  placeholder="HP Petrol Pump refill..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <div>
                <label className="label">
                  Payment Screenshot (required ≥ ₹500 for verified status)
                </label>
                <label className="flex items-center justify-center gap-2 border border-dashed border-[#988686] rounded-lg py-3 px-3 text-xs text-[#5C4E4E] hover:bg-[#ECEBEB] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {uploading
                    ? "Uploading..."
                    : proofPath
                    ? "Screenshot attached ✓"
                    : "Upload payment proof (JPG/PNG)"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleProofUpload}
                  />
                </label>
              </div>
              <button type="submit" disabled={saving || uploading} className="btn-primary w-full">
                {saving ? "Saving..." : "Log Expense"}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#5C4E4E]">
                One-tap add to today&apos;s protein tracker:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={saving}
                    onClick={() => quickAddProtein(p.protein_g, p.label)}
                    className="border border-[#988686]/60 bg-white hover:border-[#5C4E4E] hover:bg-[#ECEBEB] rounded-xl p-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-[#000000]">
                      +{p.protein_g}g
                    </div>
                    <div className="text-xs text-[#5C4E4E]">{p.label}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
