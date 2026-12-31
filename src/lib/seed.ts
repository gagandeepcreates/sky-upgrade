import type { Client } from "@libsql/client";

/**
 * Seeds ONLY essential baseline configuration (settings, default categories,
 * and quick-tap protein presets). Zero dummy/sample personal records are created.
 */
export async function seedDatabaseIfEmpty(client: Client): Promise<void> {
  const countRes = await client.execute("SELECT COUNT(*) AS cnt FROM budget_categories");
  const cnt = Number(countRes.rows[0]?.cnt ?? 0);
  if (cnt > 0) return;

  await client.batch(
    [
      // App defaults
      { sql: "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)", args: ["proof_threshold_inr", "500"] },
      { sql: "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)", args: ["default_protein_target_g", "120"] },
      { sql: "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)", args: ["currency_symbol", "₹"] },

      // Clean starter budget categories (all start at ₹0 spent)
      {
        sql: "INSERT OR IGNORE INTO budget_categories (id, name, icon, color, monthly_limit, kind, is_default, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
        args: ["cat_petrol", "Petrol", "Fuel", "#5C4E4E", 1000, "variable", 1],
      },
      {
        sql: "INSERT OR IGNORE INTO budget_categories (id, name, icon, color, monthly_limit, kind, is_default, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
        args: ["cat_shopping", "Online Shopping", "ShoppingBag", "#5C4E4E", 2500, "variable", 2],
      },
      {
        sql: "INSERT OR IGNORE INTO budget_categories (id, name, icon, color, monthly_limit, kind, is_default, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
        args: ["cat_restaurants", "Restaurants", "Utensils", "#5C4E4E", 2000, "variable", 3],
      },
      {
        sql: "INSERT OR IGNORE INTO budget_categories (id, name, icon, color, monthly_limit, kind, is_default, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
        args: ["cat_diet", "Diet & Supplements", "Beef", "#5C4E4E", 3500, "variable", 4],
      },
      {
        sql: "INSERT OR IGNORE INTO budget_categories (id, name, icon, color, monthly_limit, kind, is_default, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
        args: ["cat_skills", "Sports & Skills", "Trophy", "#5C4E4E", 2000, "variable", 5],
      },
      {
        sql: "INSERT OR IGNORE INTO budget_categories (id, name, icon, color, monthly_limit, kind, is_default, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
        args: ["cat_fixed", "Fixed Bills", "Receipt", "#000000", 4000, "fixed", 6],
      },
      {
        sql: "INSERT OR IGNORE INTO budget_categories (id, name, icon, color, monthly_limit, kind, is_default, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
        args: ["cat_others", "Others", "MoreHorizontal", "#988686", 1500, "variable", 7],
      },

      // Quick-tap protein presets (no daily logs created)
      {
        sql: "INSERT OR IGNORE INTO protein_presets (id, label, protein_g, estimated_cost_inr, sort_order) VALUES (?, ?, ?, ?, ?)",
        args: ["pr_whey", "Whey Scoop", 25, 0, 1],
      },
      {
        sql: "INSERT OR IGNORE INTO protein_presets (id, label, protein_g, estimated_cost_inr, sort_order) VALUES (?, ?, ?, ?, ?)",
        args: ["pr_eggs", "3 Boiled Eggs", 18, 0, 2],
      },
      {
        sql: "INSERT OR IGNORE INTO protein_presets (id, label, protein_g, estimated_cost_inr, sort_order) VALUES (?, ?, ?, ?, ?)",
        args: ["pr_chicken", "Chicken / Paneer Bowl", 35, 0, 3],
      },
      {
        sql: "INSERT OR IGNORE INTO protein_presets (id, label, protein_g, estimated_cost_inr, sort_order) VALUES (?, ?, ?, ?, ?)",
        args: ["pr_curd", "Greek Yogurt / Curd", 12, 0, 4],
      },
    ],
    "write"
  );
}
