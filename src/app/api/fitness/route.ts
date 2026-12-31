import { NextRequest, NextResponse } from "next/server";
import {
  getDb,
  getOrCreateDailyHealthLog,
  getOrCreateMonthlyFitness,
  listActivities,
  listProteinPresets,
} from "@/lib/db";
import { getMonthKey, getTodayISO } from "@/lib/dates";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const date = req.nextUrl.searchParams.get("date") || getTodayISO();
    const month = req.nextUrl.searchParams.get("month") || getMonthKey(date);

    const [
      today,
      monthlyFitness,
      presets,
      allActivities,
      historyRes,
      expensesRes,
      allRecentRes,
    ] = await Promise.all([
      getOrCreateDailyHealthLog(date),
      getOrCreateMonthlyFitness(month),
      listProteinPresets(),
      listActivities(),
      db.execute(
        `SELECT d.*, a.name AS workout_activity_name
         FROM daily_health_logs d
         LEFT JOIN activities a ON a.id = d.workout_activity_id
         ORDER BY d.date DESC LIMIT 14`
      ),
      db.execute({
        sql: `SELECT e.*, c.name AS category_name, c.color AS category_color
              FROM expenses e
              JOIN budget_categories c ON c.id = e.category_id
              WHERE e.month_key = ? AND (e.source_branch = 'diet_fitness' OR e.category_id = 'cat_diet' OR e.linked_entity_id IN (SELECT id FROM activities WHERE is_fitness = 1))
              ORDER BY e.date DESC`,
        args: [month],
      }),
      db.execute(
        "SELECT date, workout_done, protein_g, protein_target_g FROM daily_health_logs ORDER BY date DESC LIMIT 30"
      ),
    ]);

    const fitnessActivities = allActivities.filter((a) => Number(a.is_fitness) === 1);
    const history = [...historyRes.rows].reverse();
    const expenses = expensesRes.rows as unknown as Array<{ amount_inr: number; category_id: string }>;
    const totalSpend = expenses.reduce((s, e) => s + Number(e.amount_inr), 0);

    const allRecent = allRecentRes.rows as unknown as Array<{
      date: string;
      workout_done: number;
      protein_g: number;
      protein_target_g: number;
    }>;

    let workoutStreak = 0;
    for (const row of allRecent) {
      if (Number(row.workout_done) === 1) workoutStreak += 1;
      else if (row.date !== date) break;
    }

    let proteinStreak = 0;
    for (const row of allRecent) {
      if (Number(row.protein_g) >= Number(row.protein_target_g)) proteinStreak += 1;
      else if (row.date !== date) break;
    }

    return NextResponse.json({
      date,
      month,
      today,
      monthlyFitness,
      presets,
      fitnessActivities,
      history,
      expenses,
      totalSpend,
      workoutStreak,
      proteinStreak,
    });
  } catch (err) {
    console.error("Fitness GET error:", err);
    return NextResponse.json({ error: "Failed to load fitness data" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = await getDb();
    const body = await req.json();
    const type = body.type || "daily";

    if (type === "monthly") {
      const month = String(body.month_key || getMonthKey());
      await getOrCreateMonthlyFitness(month);
      await db.execute({
        sql: `UPDATE monthly_fitness
              SET primary_activity_id = ?,
                  monthly_goal = COALESCE(?, monthly_goal),
                  budget_limit_inr = COALESCE(?, budget_limit_inr),
                  protein_target_g = COALESCE(?, protein_target_g)
              WHERE month_key = ?`,
        args: [
          body.primary_activity_id !== undefined ? body.primary_activity_id || null : null,
          body.monthly_goal ?? null,
          body.budget_limit_inr !== undefined ? Number(body.budget_limit_inr) : null,
          body.protein_target_g !== undefined ? Number(body.protein_target_g) : null,
          month,
        ],
      });
      if (body.protein_target_g !== undefined) {
        const today = getTodayISO();
        await getOrCreateDailyHealthLog(today);
        await db.execute({
          sql: "UPDATE daily_health_logs SET protein_target_g = ? WHERE date = ?",
          args: [Number(body.protein_target_g), today],
        });
      }
      return NextResponse.json({ ok: true });
    }

    const date = String(body.date || getTodayISO());
    const current = await getOrCreateDailyHealthLog(date);

    if (type === "add_protein") {
      const delta = Number(body.grams || 0);
      const next = Math.max(0, Number(current.protein_g) + delta);
      await db.execute({
        sql: "UPDATE daily_health_logs SET protein_g = ? WHERE date = ?",
        args: [next, date],
      });
      return NextResponse.json({ ok: true, protein_g: next });
    }

    await db.execute({
      sql: `UPDATE daily_health_logs
            SET protein_g = COALESCE(?, protein_g),
                protein_target_g = COALESCE(?, protein_target_g),
                water_liters = COALESCE(?, water_liters),
                sleep_hours = COALESCE(?, sleep_hours),
                weight_kg = ?,
                workout_activity_id = ?,
                workout_done = COALESCE(?, workout_done),
                note = COALESCE(?, note)
            WHERE date = ?`,
      args: [
        body.protein_g !== undefined ? Math.max(0, Number(body.protein_g)) : null,
        body.protein_target_g !== undefined ? Math.max(10, Number(body.protein_target_g)) : null,
        body.water_liters !== undefined ? Math.max(0, Number(body.water_liters)) : null,
        body.sleep_hours !== undefined ? Math.max(0, Number(body.sleep_hours)) : null,
        body.weight_kg !== undefined
          ? body.weight_kg === null || body.weight_kg === ""
            ? null
            : Number(body.weight_kg)
          : current.weight_kg,
        body.workout_activity_id !== undefined
          ? body.workout_activity_id || null
          : current.workout_activity_id,
        body.workout_done !== undefined ? (body.workout_done ? 1 : 0) : null,
        body.note ?? null,
        date,
      ],
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Fitness POST error:", err);
    return NextResponse.json({ error: "Failed to save fitness data" }, { status: 500 });
  }
}
