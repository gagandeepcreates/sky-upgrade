import { NextRequest, NextResponse } from "next/server";
import {
  computeProofStatus,
  getDb,
  getSettings,
  listCategories,
  listExpenses,
  listIncome,
  makeId,
} from "@/lib/db";
import {
  formatShortMonth,
  getMonthKey,
  getRecentMonthKeys,
  getTodayISO,
} from "@/lib/dates";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const month = req.nextUrl.searchParams.get("month") || getMonthKey();
    const [categories, expenses, income, settings] = await Promise.all([
      listCategories(),
      listExpenses(month),
      listIncome(month),
      getSettings(),
    ]);

    const monthKeys = getRecentMonthKeys(month, 4);
    const placeholders = monthKeys.map(() => "?").join(",");
    const groupedRes = await db.execute({
      sql: `SELECT month_key, category_id, SUM(amount_inr) AS total
            FROM expenses
            WHERE month_key IN (${placeholders})
            GROUP BY month_key, category_id`,
      args: monthKeys,
    });
    const grouped = groupedRes.rows as unknown as Array<{
      month_key: string;
      category_id: string;
      total: number;
    }>;

    const momSeries = monthKeys.map((mk) => {
      const row: Record<string, string | number> = {
        monthKey: mk,
        label: formatShortMonth(mk),
        total: 0,
      };
      for (const cat of categories) {
        row[cat.id] = 0;
      }
      for (const g of grouped) {
        if (g.month_key === mk) {
          const val = Number(g.total);
          row[g.category_id] = val;
          row.total = Number(row.total) + val;
        }
      }
      return row;
    });

    const totalSpent = expenses.reduce((s, e) => s + Number(e.amount_inr), 0);
    const totalIncome = income.reduce((s, i) => s + Number(i.amount_inr), 0);
    const fixedSpent = expenses
      .filter((e) => categories.find((c) => c.id === e.category_id)?.kind === "fixed")
      .reduce((s, e) => s + Number(e.amount_inr), 0);

    return NextResponse.json({
      month,
      categories,
      expenses,
      income,
      settings,
      momSeries,
      summary: {
        totalSpent,
        totalIncome,
        netSavings: totalIncome - totalSpent,
        fixedSpent,
        variableSpent: totalSpent - fixedSpent,
        pendingProofs: expenses.filter((e) => e.proof_status === "pending").length,
      },
    });
  } catch (err) {
    console.error("Finance GET error:", err);
    return NextResponse.json({ error: "Failed to load finance data" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = await getDb();
    const body = await req.json();
    const type = body.type || "expense";

    if (type === "expense") {
      const amount = Number(body.amount_inr);
      if (!Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 });
      }
      const categoryId = String(body.category_id || "cat_others");
      const date = String(body.date || getTodayISO());
      const monthKey = getMonthKey(date);
      const paymentMode = String(body.payment_mode || "upi");
      const proofPath = body.proof_image_path ? String(body.proof_image_path) : null;
      const settings = await getSettings();
      const proofStatus = computeProofStatus(
        amount,
        paymentMode,
        Boolean(proofPath),
        settings.proof_threshold_inr
      );
      const sourceBranch = String(body.source_branch || "manual");
      const id = makeId("exp");

      await db.execute({
        sql: `INSERT INTO expenses (id, amount_inr, category_id, date, month_key, note, payment_mode, proof_image_path, proof_status, source_branch, linked_entity_id, linked_label)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          amount,
          categoryId,
          date,
          monthKey,
          String(body.note || ""),
          paymentMode,
          proofPath,
          proofStatus,
          sourceBranch,
          body.linked_entity_id ? String(body.linked_entity_id) : null,
          body.linked_label ? String(body.linked_label) : null,
        ],
      });

      const createdRes = await db.execute({
        sql: `SELECT e.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
              FROM expenses e JOIN budget_categories c ON c.id = e.category_id
              WHERE e.id = ?`,
        args: [id],
      });
      return NextResponse.json({ item: createdRes.rows[0] }, { status: 201 });
    }

    if (type === "income") {
      const amount = Number(body.amount_inr);
      if (!Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json({ error: "Income amount must be > 0" }, { status: 400 });
      }
      const date = String(body.date || getTodayISO());
      const id = makeId("inc");
      await db.execute({
        sql: `INSERT INTO income_entries (id, amount_inr, source, date, month_key, note)
              VALUES (?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          amount,
          String(body.source || "Income"),
          date,
          getMonthKey(date),
          String(body.note || ""),
        ],
      });
      return NextResponse.json({ id }, { status: 201 });
    }

    if (type === "category") {
      const id = makeId("cat");
      const name = String(body.name || "").trim();
      if (!name) return NextResponse.json({ error: "Category name required" }, { status: 400 });
      await db.execute({
        sql: `INSERT INTO budget_categories (id, name, icon, color, monthly_limit, kind, is_default, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, 0, 99)`,
        args: [
          id,
          name,
          String(body.icon || "Wallet"),
          String(body.color || "#5C4E4E"),
          Number(body.monthly_limit || 0),
          body.kind === "fixed" ? "fixed" : "variable",
        ],
      });
      return NextResponse.json({ id }, { status: 201 });
    }

    if (type === "settings") {
      if (body.proof_threshold_inr !== undefined) {
        await db.execute({
          sql: "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('proof_threshold_inr', ?)",
          args: [String(Number(body.proof_threshold_inr))],
        });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown type" }, { status: 400 });
  } catch (err) {
    console.error("Finance POST error:", err);
    return NextResponse.json({ error: "Failed to save record" }, { status: 500 });
  }
}
