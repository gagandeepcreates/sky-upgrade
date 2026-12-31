import { NextRequest, NextResponse } from "next/server";
import { computeProofStatus, getDb, getSettings } from "@/lib/db";
import { getMonthKey } from "@/lib/dates";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await getDb();
    const body = await req.json();
    const kind = body.type || "expense";

    if (kind === "category") {
      const existingRes = await db.execute({
        sql: "SELECT * FROM budget_categories WHERE id = ?",
        args: [id],
      });
      if (!existingRes.rows[0]) return NextResponse.json({ error: "Not found" }, { status: 404 });
      await db.execute({
        sql: `UPDATE budget_categories
              SET name = COALESCE(?, name),
                  monthly_limit = COALESCE(?, monthly_limit),
                  kind = COALESCE(?, kind),
                  color = COALESCE(?, color)
              WHERE id = ?`,
        args: [
          body.name ?? null,
          body.monthly_limit !== undefined ? Number(body.monthly_limit) : null,
          body.kind ?? null,
          body.color ?? null,
          id,
        ],
      });
      return NextResponse.json({ ok: true });
    }

    const existingRes = await db.execute({
      sql: "SELECT * FROM expenses WHERE id = ?",
      args: [id],
    });
    const existing = existingRes.rows[0] as unknown as
      | { amount_inr: number; payment_mode: string; proof_image_path: string | null; date: string }
      | undefined;
    if (!existing) return NextResponse.json({ error: "Expense not found" }, { status: 404 });

    const amount = body.amount_inr !== undefined ? Number(body.amount_inr) : Number(existing.amount_inr);
    const paymentMode = body.payment_mode ?? existing.payment_mode;
    const proofPath =
      body.proof_image_path !== undefined ? body.proof_image_path : existing.proof_image_path;
    const date = body.date ?? existing.date;
    const settings = await getSettings();
    const proofStatus = computeProofStatus(
      amount,
      paymentMode,
      Boolean(proofPath),
      settings.proof_threshold_inr
    );

    await db.execute({
      sql: `UPDATE expenses
            SET amount_inr = ?,
                category_id = COALESCE(?, category_id),
                date = ?,
                month_key = ?,
                note = COALESCE(?, note),
                payment_mode = ?,
                proof_image_path = ?,
                proof_status = ?
            WHERE id = ?`,
      args: [
        amount,
        body.category_id ?? null,
        date,
        getMonthKey(date),
        body.note ?? null,
        paymentMode,
        proofPath,
        proofStatus,
        id,
      ],
    });

    return NextResponse.json({ ok: true, proof_status: proofStatus });
  } catch (err) {
    console.error("Finance PATCH error:", err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await getDb();
    const kind = req.nextUrl.searchParams.get("type") || "expense";
    if (kind === "income") {
      await db.execute({ sql: "DELETE FROM income_entries WHERE id = ?", args: [id] });
    } else if (kind === "category") {
      await db.execute({
        sql: "DELETE FROM budget_categories WHERE id = ? AND is_default = 0",
        args: [id],
      });
    } else {
      await db.execute({ sql: "DELETE FROM expenses WHERE id = ?", args: [id] });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Finance DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
