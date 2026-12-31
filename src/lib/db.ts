import { createClient, type Client } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  Activity,
  AppSettings,
  BudgetCategory,
  DailyHealthLog,
  Expense,
  IncomeEntry,
  MonthlyFitness,
  ProteinPreset,
  WeeklyPlan,
  WeeklyReview,
} from "./types";
import { getMonthKey } from "./dates";
import { seedDatabaseIfEmpty } from "./seed";

let clientInstance: Client | null = null;
let initPromise: Promise<Client> | null = null;

export function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

function resolveDatabaseUrl(): string {
  if (process.env.TURSO_DATABASE_URL) {
    return process.env.TURSO_DATABASE_URL;
  }
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "sky-upgrade.db").replace(/\\/g, "/");
  return `file:${dbPath}`;
}

async function initSchema(client: Client): Promise<void> {
  await client.batch(
    [
      "PRAGMA foreign_keys = ON;",
      `CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS budget_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        icon TEXT NOT NULL DEFAULT 'Wallet',
        color TEXT NOT NULL DEFAULT '#5C4E4E',
        monthly_limit REAL NOT NULL DEFAULT 0,
        kind TEXT NOT NULL DEFAULT 'variable' CHECK (kind IN ('fixed', 'variable')),
        is_default INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0
      );`,
      `CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY,
        amount_inr REAL NOT NULL,
        category_id TEXT NOT NULL,
        date TEXT NOT NULL,
        month_key TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        payment_mode TEXT NOT NULL DEFAULT 'upi' CHECK (payment_mode IN ('upi', 'card', 'cash', 'bank_transfer')),
        proof_image_path TEXT,
        proof_status TEXT NOT NULL DEFAULT 'not_required' CHECK (proof_status IN ('verified', 'pending', 'not_required')),
        source_branch TEXT NOT NULL DEFAULT 'manual' CHECK (source_branch IN ('manual', 'skill_board', 'diet_fitness')),
        linked_entity_id TEXT,
        linked_label TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (category_id) REFERENCES budget_categories(id) ON DELETE RESTRICT
      );`,
      `CREATE INDEX IF NOT EXISTS idx_expenses_month ON expenses(month_key);`,
      `CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);`,
      `CREATE TABLE IF NOT EXISTS income_entries (
        id TEXT PRIMARY KEY,
        amount_inr REAL NOT NULL,
        source TEXT NOT NULL,
        date TEXT NOT NULL,
        month_key TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );`,
      `CREATE INDEX IF NOT EXISTS idx_income_month ON income_entries(month_key);`,
      `CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('study', 'new_skill')),
        is_fitness INTEGER NOT NULL DEFAULT 0,
        default_category_id TEXT,
        color TEXT NOT NULL DEFAULT '#5C4E4E',
        in_backlog INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (default_category_id) REFERENCES budget_categories(id) ON DELETE SET NULL
      );`,
      `CREATE TABLE IF NOT EXISTS weekly_plans (
        id TEXT PRIMARY KEY,
        month_key TEXT NOT NULL,
        week_number INTEGER NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        activity_id TEXT NOT NULL,
        target_sessions INTEGER NOT NULL DEFAULT 3,
        completed_sessions INTEGER NOT NULL DEFAULT 0,
        target_hours REAL NOT NULL DEFAULT 3,
        logged_hours REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed', 'skipped')),
        reflection_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
      );`,
      `CREATE INDEX IF NOT EXISTS idx_weekly_plans_month ON weekly_plans(month_key);`,
      `CREATE TABLE IF NOT EXISTS protein_presets (
        id TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        protein_g INTEGER NOT NULL,
        estimated_cost_inr REAL NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0
      );`,
      `CREATE TABLE IF NOT EXISTS daily_health_logs (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL UNIQUE,
        protein_g INTEGER NOT NULL DEFAULT 0,
        protein_target_g INTEGER NOT NULL DEFAULT 120,
        water_liters REAL NOT NULL DEFAULT 0,
        sleep_hours REAL NOT NULL DEFAULT 0,
        weight_kg REAL,
        workout_activity_id TEXT,
        workout_done INTEGER NOT NULL DEFAULT 0,
        note TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (workout_activity_id) REFERENCES activities(id) ON DELETE SET NULL
      );`,
      `CREATE TABLE IF NOT EXISTS monthly_fitness (
        id TEXT PRIMARY KEY,
        month_key TEXT NOT NULL UNIQUE,
        primary_activity_id TEXT,
        monthly_goal TEXT NOT NULL DEFAULT '',
        budget_limit_inr REAL NOT NULL DEFAULT 2500,
        protein_target_g INTEGER NOT NULL DEFAULT 120,
        FOREIGN KEY (primary_activity_id) REFERENCES activities(id) ON DELETE SET NULL
      );`,
      `CREATE TABLE IF NOT EXISTS weekly_reviews (
        id TEXT PRIMARY KEY,
        week_key TEXT NOT NULL UNIQUE,
        month_key TEXT NOT NULL,
        week_number INTEGER NOT NULL,
        wins TEXT NOT NULL DEFAULT '',
        misses TEXT NOT NULL DEFAULT '',
        next_week_focus TEXT NOT NULL DEFAULT '',
        energy_score INTEGER NOT NULL DEFAULT 4,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );`,
    ],
    "write"
  );
}

export async function getDb(): Promise<Client> {
  if (clientInstance) return clientInstance;
  if (!initPromise) {
    initPromise = (async () => {
      const client = createClient({
        url: resolveDatabaseUrl(),
        authToken: process.env.TURSO_AUTH_TOKEN || undefined,
      });
      await initSchema(client);
      await seedDatabaseIfEmpty(client);
      clientInstance = client;
      return client;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDb();
  const res = await db.execute("SELECT key, value FROM app_settings");
  const map = new Map<string, string>();
  for (const r of res.rows) {
    map.set(String(r.key), String(r.value));
  }
  return {
    proof_threshold_inr: Number(map.get("proof_threshold_inr") ?? 500),
    default_protein_target_g: Number(map.get("default_protein_target_g") ?? 120),
    currency_symbol: map.get("currency_symbol") ?? "₹",
  };
}

export function computeProofStatus(
  amount: number,
  paymentMode: string,
  hasProof: boolean,
  threshold: number
): "verified" | "pending" | "not_required" {
  if (hasProof) return "verified";
  if (paymentMode === "cash" && amount < threshold) return "not_required";
  if (amount >= threshold) return "pending";
  return "not_required";
}

// --- Finance helpers ---
export async function listCategories(): Promise<BudgetCategory[]> {
  const db = await getDb();
  const res = await db.execute(
    "SELECT * FROM budget_categories ORDER BY sort_order ASC, name ASC"
  );
  return res.rows as unknown as BudgetCategory[];
}

export async function listExpenses(monthKey: string): Promise<Expense[]> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT e.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
          FROM expenses e
          JOIN budget_categories c ON c.id = e.category_id
          WHERE e.month_key = ?
          ORDER BY e.date DESC, e.created_at DESC`,
    args: [monthKey],
  });
  return res.rows as unknown as Expense[];
}

export async function listIncome(monthKey: string): Promise<IncomeEntry[]> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT * FROM income_entries WHERE month_key = ? ORDER BY date DESC, created_at DESC",
    args: [monthKey],
  });
  return res.rows as unknown as IncomeEntry[];
}

// --- Activity & Skill Board helpers ---
export async function listActivities(): Promise<Activity[]> {
  const db = await getDb();
  const res = await db.execute(
    "SELECT * FROM activities ORDER BY in_backlog ASC, kind ASC, name ASC"
  );
  return res.rows as unknown as Activity[];
}

export async function listWeeklyPlans(monthKey: string): Promise<WeeklyPlan[]> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT wp.*, a.name AS activity_name, a.kind AS activity_kind,
                 a.is_fitness AS activity_is_fitness, a.color AS activity_color
          FROM weekly_plans wp
          JOIN activities a ON a.id = wp.activity_id
          WHERE wp.month_key = ?
          ORDER BY wp.week_number ASC, a.kind ASC, a.name ASC`,
    args: [monthKey],
  });
  return res.rows as unknown as WeeklyPlan[];
}

// --- Diet & Fitness helpers ---
export async function listProteinPresets(): Promise<ProteinPreset[]> {
  const db = await getDb();
  const res = await db.execute("SELECT * FROM protein_presets ORDER BY sort_order ASC");
  return res.rows as unknown as ProteinPreset[];
}

export async function getOrCreateDailyHealthLog(date: string): Promise<DailyHealthLog> {
  const db = await getDb();
  const existing = await db.execute({
    sql: `SELECT d.*, a.name AS workout_activity_name
          FROM daily_health_logs d
          LEFT JOIN activities a ON a.id = d.workout_activity_id
          WHERE d.date = ?`,
    args: [date],
  });
  if (existing.rows[0]) {
    return existing.rows[0] as unknown as DailyHealthLog;
  }

  const settings = await getSettings();
  const monthKey = getMonthKey(date);
  const mfRes = await db.execute({
    sql: "SELECT protein_target_g, primary_activity_id FROM monthly_fitness WHERE month_key = ?",
    args: [monthKey],
  });
  const mf = mfRes.rows[0] as unknown as
    | { protein_target_g: number; primary_activity_id: string | null }
    | undefined;

  const id = makeId("hl");
  await db.execute({
    sql: `INSERT OR IGNORE INTO daily_health_logs (id, date, protein_g, protein_target_g, water_liters, sleep_hours, workout_activity_id, workout_done, note)
          VALUES (?, ?, 0, ?, 0, 0, ?, 0, '')`,
    args: [
      id,
      date,
      mf?.protein_target_g ?? settings.default_protein_target_g,
      mf?.primary_activity_id ?? null,
    ],
  });

  const created = await db.execute({
    sql: `SELECT d.*, a.name AS workout_activity_name
          FROM daily_health_logs d
          LEFT JOIN activities a ON a.id = d.workout_activity_id
          WHERE d.date = ?`,
    args: [date],
  });
  return created.rows[0] as unknown as DailyHealthLog;
}

export async function getOrCreateMonthlyFitness(monthKey: string): Promise<MonthlyFitness> {
  const db = await getDb();
  const existing = await db.execute({
    sql: `SELECT mf.*, a.name AS primary_activity_name
          FROM monthly_fitness mf
          LEFT JOIN activities a ON a.id = mf.primary_activity_id
          WHERE mf.month_key = ?`,
    args: [monthKey],
  });
  if (existing.rows[0]) {
    return existing.rows[0] as unknown as MonthlyFitness;
  }

  const settings = await getSettings();
  const id = makeId("mf");
  await db.execute({
    sql: `INSERT OR IGNORE INTO monthly_fitness (id, month_key, primary_activity_id, monthly_goal, budget_limit_inr, protein_target_g)
          VALUES (?, ?, NULL, 'Stay consistent with workouts & hit daily protein', 2500, ?)`,
    args: [id, monthKey, settings.default_protein_target_g],
  });

  const created = await db.execute({
    sql: `SELECT mf.*, a.name AS primary_activity_name
          FROM monthly_fitness mf
          LEFT JOIN activities a ON a.id = mf.primary_activity_id
          WHERE mf.month_key = ?`,
    args: [monthKey],
  });
  return created.rows[0] as unknown as MonthlyFitness;
}

// --- Weekly Review helpers ---
export async function listWeeklyReviews(monthKey?: string): Promise<WeeklyReview[]> {
  const db = await getDb();
  if (monthKey) {
    const res = await db.execute({
      sql: "SELECT * FROM weekly_reviews WHERE month_key = ? ORDER BY week_number DESC",
      args: [monthKey],
    });
    return res.rows as unknown as WeeklyReview[];
  }
  const res = await db.execute(
    "SELECT * FROM weekly_reviews ORDER BY month_key DESC, week_number DESC"
  );
  return res.rows as unknown as WeeklyReview[];
}
