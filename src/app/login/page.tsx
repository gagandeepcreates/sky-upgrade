"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid credentials");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#D1D0D0] flex items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="card max-w-sm w-full p-7 space-y-5 bg-[#F5F4F4]"
      >
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-[#000000] text-[#F5F4F4] flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#000000]">
            Sky Upgrade
          </h1>
          <p className="text-xs text-[#5C4E4E]">
            Private life tracker — sign in with your personal email to continue.
          </p>
        </div>

        {error && (
          <div className="text-xs p-2.5 rounded-lg bg-[#000000] text-[#F5F4F4] text-center">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="solipuramgagandeep@mail.com"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#5C4E4E] cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Remember this device for 30 days
          </label>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          <Lock className="w-3.5 h-3.5" />
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}
