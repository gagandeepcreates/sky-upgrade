import { NextRequest, NextResponse } from "next/server";
import { getDb, listActivities, listWeeklyPlans, makeId } from "@/lib/db";
import { getCalendarWeeksForMonth, getMonthKey } from "@/lib/dates";

export async function GET(req: NextRequest) {
  try {
    const month = req.nextUrl.searchParams.get("month") || getMonthKey();
    const db = await getDb();
    const weeks = getCalendarWeeksForMonth(month);
    const [activities, plans, skillExpensesRes] = await Promise.all([
      listActivities(),
      listWeeklyPlans(month),
      db.execute({
        sql: `SELECT * FROM expenses
              WHERE month_key = ? AND source_branch = 'skill_board'
              ORDER BY date DESC`,
        args: [month],
      }),
    ]);

    return NextResponse.json({
      month,
      weeks,
      activities,
      plans,
      skillExpenses: skillExpensesRes.rows,
    });
  } catch (err) {
    console.error("Skills GET error:", err);
    return NextResponse.json({ error: "Failed to load skills" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = await getDb();
    const body = await req.json();
    const type = body.type || "plan";

    if (type === "activity") {
      const name = String(body.name || "").trim();
      if (!name) return NextResponse.json({ error: "Activity name required" }, { status: 400 });
      const id = makeId("act");
      await db.execute({
        sql: `INSERT INTO activities (id, name, kind, is_fitness, default_category_id, color, in_backlog)
              VALUES (?, ?, ?, ?, 'cat_skills', ?, ?)`,
        args: [
          id,
          name,
          body.kind === "study" ? "study" : "new_skill",
          body.is_fitness ? 1 : 0,
          String(body.color || "#5C4E4E"),
          body.in_backlog ? 1 : 0,
        ],
      });
      return NextResponse.json({ id }, { status: 201 });
    }

    const month = String(body.month_key || getMonthKey());
    const weekNumber = Number(body.week_number || 1);
    const weeks = getCalendarWeeksForMonth(month);
    const targetWeek = weeks.find((w) => w.weekNumber === weekNumber) ?? weeks[0];
    const activityId = String(body.activity_id || "");
    if (!activityId) {
      return NextResponse.json({ error: "Activity is required" }, { status: 400 });
    }

    const id = makeId("wp");
    await db.execute({
      sql: `INSERT INTO weekly_plans (id, month_key, week_number, start_date, end_date, activity_id, target_sessions, completed_sessions, target_hours, logged_hours, status, reflection_note)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 0, 'planned', '')`,
      args: [
        id,
        month,
        targetWeek.weekNumber,
        targetWeek.startDate,
        targetWeek.endDate,
        activityId,
        Number(body.target_sessions || 3),
        Number(body.target_hours || 3),
      ],
    });

    await db.execute({
      sql: "UPDATE activities SET in_backlog = 0 WHERE id = ?",
      args: [activityId],
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    console.error("Skills POST error:", err);
    return NextResponse.json({ error: "Failed to save skill item" }, { status: 500 });
  }
}
