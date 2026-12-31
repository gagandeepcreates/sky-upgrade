import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await getDb();
    const body = await req.json();

    if (body.type === "activity") {
      await db.execute({
        sql: `UPDATE activities
              SET name = COALESCE(?, name),
                  is_fitness = COALESCE(?, is_fitness),
                  in_backlog = COALESCE(?, in_backlog),
                  color = COALESCE(?, color)
              WHERE id = ?`,
        args: [
          body.name ?? null,
          body.is_fitness !== undefined ? (body.is_fitness ? 1 : 0) : null,
          body.in_backlog !== undefined ? (body.in_backlog ? 1 : 0) : null,
          body.color ?? null,
          id,
        ],
      });
      return NextResponse.json({ ok: true });
    }

    const existingRes = await db.execute({
      sql: "SELECT * FROM weekly_plans WHERE id = ?",
      args: [id],
    });
    const existing = existingRes.rows[0] as unknown as
      | { target_sessions: number; completed_sessions: number; status: string }
      | undefined;
    if (!existing) return NextResponse.json({ error: "Plan not found" }, { status: 404 });

    const completedSessions =
      body.completed_sessions !== undefined
        ? Math.max(0, Number(body.completed_sessions))
        : Number(existing.completed_sessions);
    const targetSessions =
      body.target_sessions !== undefined
        ? Math.max(1, Number(body.target_sessions))
        : Number(existing.target_sessions);

    let status = body.status ?? existing.status;
    if (body.status === undefined) {
      if (completedSessions >= targetSessions) status = "completed";
      else if (completedSessions > 0) status = "in_progress";
      else status = "planned";
    }

    await db.execute({
      sql: `UPDATE weekly_plans
            SET completed_sessions = ?,
                target_sessions = ?,
                logged_hours = COALESCE(?, logged_hours),
                target_hours = COALESCE(?, target_hours),
                status = ?,
                reflection_note = COALESCE(?, reflection_note)
            WHERE id = ?`,
      args: [
        completedSessions,
        targetSessions,
        body.logged_hours !== undefined ? Number(body.logged_hours) : null,
        body.target_hours !== undefined ? Number(body.target_hours) : null,
        status,
        body.reflection_note ?? null,
        id,
      ],
    });

    return NextResponse.json({ ok: true, status, completed_sessions: completedSessions });
  } catch (err) {
    console.error("Skills PATCH error:", err);
    return NextResponse.json({ error: "Failed to update plan" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await getDb();
    const type = req.nextUrl.searchParams.get("type") || "plan";
    if (type === "activity") {
      await db.execute({ sql: "DELETE FROM activities WHERE id = ?", args: [id] });
    } else {
      await db.execute({ sql: "DELETE FROM weekly_plans WHERE id = ?", args: [id] });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Skills DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
