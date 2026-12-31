"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  CalendarRange,
  Dumbbell,
  ClipboardCheck,
  FileText,
  Plus,
  Sparkles,
  LogOut,
} from "lucide-react";
import { QuickAddModal } from "./QuickAddModal";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/finance", label: "Finance", icon: Wallet },
  { href: "/skills", label: "Skill Board", icon: CalendarRange },
  { href: "/fitness", label: "Diet & Fitness", icon: Dumbbell },
  { href: "/review", label: "Weekly Review", icon: ClipboardCheck },
  { href: "/recap", label: "Monthly Recap", icon: FileText },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  // Sync fresh data whenever switching back to the tab on phone or laptop
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        window.dispatchEvent(new CustomEvent("sky-upgrade:refresh"));
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Standalone login page without app chrome
  if (pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <div className="print-root min-h-screen flex bg-[#D1D0D0] text-[#000000]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden md:flex md:flex-col md:w-60 md:fixed md:inset-y-0 bg-[#ECEBEB] border-r border-[#988686]/60 px-3 py-5 z-30">
        <Link href="/" className="flex items-center gap-2.5 px-3 mb-6">
          <div className="w-8 h-8 rounded-lg bg-[#000000] text-[#F5F4F4] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="font-display font-semibold text-base leading-tight text-[#000000]">
              Sky Upgrade
            </div>
            <div className="text-[11px] text-[#5C4E4E]">Life Operating System</div>
          </div>
        </Link>

        <button
          onClick={() => setQuickAddOpen(true)}
          className="btn-primary w-full mb-5 justify-center"
        >
          <Plus className="w-4 h-4" />
          Quick Add
        </button>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#000000] text-[#F5F4F4]"
                    : "text-[#5C4E4E] hover:bg-[#988686]/25 hover:text-[#000000]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#988686]/40 space-y-2.5">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#5C4E4E] hover:bg-[#988686]/25 hover:text-[#000000] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
          <div className="px-3 text-[11px] text-[#5C4E4E]">
            Single ledger • Shared skills &amp; fitness
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="print-shell-offset flex-1 md:pl-60 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="no-print md:hidden sticky top-0 z-20 bg-[#ECEBEB]/95 backdrop-blur border-b border-[#988686]/60 px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-display font-semibold text-base text-[#000000]">
            <span className="w-7 h-7 rounded-lg bg-[#000000] text-[#F5F4F4] flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            Sky Upgrade
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setQuickAddOpen(true)}
              className="btn-primary py-1.5 px-3 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg border border-[#988686]/60 text-[#5C4E4E] hover:text-[#000000] hover:bg-[#988686]/25 cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 bg-[#ECEBEB] border-t border-[#988686]/60 flex justify-around py-1.5 z-30">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                active ? "text-[#000000]" : "text-[#5C4E4E]"
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label.split(" ")[0]}
            </Link>
          );
        })}
      </nav>

      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}
