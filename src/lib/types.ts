export type BudgetKind = "fixed" | "variable";
export type ProofStatus = "verified" | "pending" | "not_required";
export type SourceBranch = "manual" | "skill_board" | "diet_fitness";
export type PaymentMode = "upi" | "card" | "cash" | "bank_transfer";

export interface BudgetCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  monthly_limit: number;
  kind: BudgetKind;
  is_default: number;
  sort_order: number;
}

export interface Expense {
  id: string;
  amount_inr: number;
  category_id: string;
  date: string; // YYYY-MM-DD
  month_key: string; // YYYY-MM
  note: string;
  payment_mode: PaymentMode;
  proof_image_path: string | null;
  proof_status: ProofStatus;
  source_branch: SourceBranch;
  linked_entity_id: string | null;
  linked_label: string | null;
  created_at: string;
  category_name?: string;
  category_color?: string;
  category_icon?: string;
}

export interface IncomeEntry {
  id: string;
  amount_inr: number;
  source: string;
  date: string;
  month_key: string;
  note: string;
  created_at: string;
}

export type ActivityKind = "study" | "new_skill";
export type PlanStatus = "planned" | "in_progress" | "completed" | "skipped";

export interface Activity {
  id: string;
  name: string;
  kind: ActivityKind;
  is_fitness: number;
  default_category_id: string | null;
  color: string;
  in_backlog: number;
  created_at: string;
}

export interface WeeklyPlan {
  id: string;
  month_key: string;
  week_number: number;
  start_date: string;
  end_date: string;
  activity_id: string;
  target_sessions: number;
  completed_sessions: number;
  target_hours: number;
  logged_hours: number;
  status: PlanStatus;
  reflection_note: string;
  created_at: string;
  activity_name?: string;
  activity_kind?: ActivityKind;
  activity_is_fitness?: number;
  activity_color?: string;
}

export interface DailyHealthLog {
  id: string;
  date: string;
  protein_g: number;
  protein_target_g: number;
  water_liters: number;
  sleep_hours: number;
  weight_kg: number | null;
  workout_activity_id: string | null;
  workout_done: number;
  note: string;
  workout_activity_name?: string | null;
}

export interface ProteinPreset {
  id: string;
  label: string;
  protein_g: number;
  estimated_cost_inr: number;
  sort_order: number;
}

export interface MonthlyFitness {
  id: string;
  month_key: string;
  primary_activity_id: string | null;
  monthly_goal: string;
  budget_limit_inr: number;
  protein_target_g: number;
  primary_activity_name?: string | null;
}

export type ContentFormat = "yt_video" | "ig_reel";
export type ContentStatus =
  | "idea"
  | "research"
  | "scripted"
  | "filmed"
  | "edited"
  | "published";

export interface ContentItem {
  id: string;
  title: string;
  format: ContentFormat;
  status: ContentStatus;
  parent_id: string | null;
  hook_text: string;
  script_markdown: string;
  thumbnail_path: string | null;
  target_date: string | null;
  published_date: string | null;
  url: string;
  views: number;
  likes: number;
  saves: number;
  notes: string;
  created_at: string;
  updated_at: string;
  parent_title?: string | null;
  child_count?: number;
}

export interface WeeklyReview {
  id: string;
  week_key: string; // YYYY-MM-Wn
  month_key: string;
  week_number: number;
  wins: string;
  misses: string;
  next_week_focus: string;
  energy_score: number;
  created_at: string;
}

export interface AppSettings {
  proof_threshold_inr: number;
  default_protein_target_g: number;
  currency_symbol: string;
}

export interface CalendarWeek {
  weekNumber: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  label: string;
  weekKey: string; // YYYY-MM-Wn
}
