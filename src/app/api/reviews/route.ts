import { NextRequest, NextResponse } from "next/server";
import { getDb, listWeeklyReviews, makeId } from "@/lib/db";
import { getMonthKey } from "@/lib/dates";

export async function GET(req: NextRequest) {
  try {
    const month = req.nextUrl.searchParams.get("month") || undefined;
    const reviews = await listWeeklyReviews(month);
    return NextResponse.json({ reviews });
  } catch (err) {
    console.error("Reviews GET error:", err);
    return NextResponse.json({ error: "Failed to load reviews" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = await getDb();
    const body = await req.json();
    const monthKey = String(body.month_key || getMonthKey());
    const weekNumber = Number(body.week_number || 1);
    const weekKey = `${monthKey}-W${weekNumber}`;

    const existingRes = await db.execute({
      sql: "SELECT id FROM weekly_reviews WHERE week_key = ?",
      args: [weekKey],
    });
    const existing = existingRes.rows[0] as unknown as { id: string } | undefined;

    if (existing) {
      await db.execute({
        sql: `UPDATE weekly_reviews
              SET wins = ?, misses = ?, next_week_focus = ?, energy_score = ?
              WHERE week_key = ?`,
        args: [
          String(body.wins || ""),
          String(body.misses || ""),
          String(body.next_week_focus || ""),
          Number(body.energy_score || 4),
          weekKey,
        ],
      });
      return NextResponse.json({ ok: true, id: existing.id });
    }

    const id = makeId("wr");
    await db.execute({
      sql: `INSERT INTO weekly_reviews (id, week_key, month_key, week_number, wins, misses, next_week_focus, energy_score)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        weekKey,
        monthKey,
        weekNumber,
        String(body.wins || ""),
        String(body.misses || ""),
        String(body.next_week_focus || ""),
        Number(body.energy_score || 4),
      ],
    });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    console.error("Reviews POST error:", err);
    return NextResponse.json({ error: "Failed to save review" }, { status: 500 });
  }
}
