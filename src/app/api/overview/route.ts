import { NextRequest, NextResponse } from "next/server";
import {
  getDb,
  getOrCreateDailyHealthLog,
  getOrCreateMonthlyFitness,
  getSettings,
  listCategories,
  listExpenses,
  listIncome,
  listWeeklyPlans,
  listWeeklyReviews,
} from "@/lib/db";
import {
  getCalendarWeeksForMonth,
  getCurrentWeekNumber,
  getMonthKey,
  getPreviousMonthKey,
  getTodayISO,
} from "@/lib/dates";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const month = req.nextUrl.searchParams.get("month") || getMonthKey();
    const today = req.nextUrl.searchParams.get("date") || getTodayISO();
    const prevMonth = getPreviousMonthKey(month);

    const [
      categories,
      expenses,
      prevExpenses,
      income,
      settings,
      allPlans,
      todayHealth,
      monthlyFitness,
      reviews,
      recentRes,
    ] = await Promise.all([
      listCategories(),
      listExpenses(month),
      listExpenses(prevMonth),
      listIncome(month),
      getSettings(),
      listWeeklyPlans(month),
      getOrCreateDailyHealthLog(today),
      getOrCreateMonthlyFitness(month),
      listWeeklyReviews(month),
      db.execute(
        "SELECT date, workout_done, protein_g, protein_target_g FROM daily_health_logs ORDER BY date DESC LIMIT 30"
      ),
    ]);

    const totalSpent = expenses.reduce((s, e) => s + Number(e.amount_inr), 0);
    const totalIncome = income.reduce((s, i) => s + Number(i.amount_inr), 0);
    const totalBudget = categories.reduce((s, c) => s + Number(c.monthly_limit), 0);
    const pendingProofs = expenses.filter((e) => e.proof_status === "pending").length;

    const spentByCat = new Map<string, number>();
    for (const e of expenses) {
      spentByCat.set(e.category_id, (spentByCat.get(e.category_id) ?? 0) + Number(e.amount_inr));
    }
    const prevSpentByCat = new Map<string, number>();
    for (const e of prevExpenses) {
      prevSpentByCat.set(
        e.category_id,
        (prevSpentByCat.get(e.category_id) ?? 0) + Number(e.amount_inr)
      );
    }

    const petrolCat = categories.find((c) => c.name.toLowerCase().includes("petrol"));
    const petrolSpent = petrolCat ? spentByCat.get(petrolCat.id) ?? 0 : 0;
    const petrolPrev =
      prevMonth !== month && petrolCat ? prevSpentByCat.get(petrolCat.id) ?? 0 : 0;
    const petrolLimit = petrolCat ? Number(petrolCat.monthly_limit) : 1000;

    const categoryRatios = categories
      .filter((c) => Number(c.monthly_limit) > 0)
      .map((c) => {
        const spent = spentByCat.get(c.id) ?? 0;
        const limit = Number(c.monthly_limit);
        return { name: c.name, spent, limit, pct: (spent / limit) * 100, color: c.color };
      })
      .sort((a, b) => b.pct - a.pct);

    const weeks = getCalendarWeeksForMonth(month);
    const currentWeekNumber = getCurrentWeekNumber(month, today);
    const currentWeek = weeks.find((w) => w.weekNumber === currentWeekNumber) ?? weeks[0];
    const currentPlans = allPlans.filter((p) => Number(p.week_number) === currentWeekNumber);

    const recentLogs = recentRes.rows as unknown as Array<{
      date: string;
      workout_done: number;
      protein_g: number;
      protein_target_g: number;
    }>;

    let workoutStreak = 0;
    for (const row of recentLogs) {
      if (Number(row.workout_done) === 1) workoutStreak += 1;
      else if (row.date !== today) break;
    }

    return NextResponse.json({
      month,
      today,
      settings,
      finance: {
        totalSpent,
        totalIncome,
        netSavings: totalIncome - totalSpent,
        totalBudget,
        pendingProofs,
        petrolSpent,
        petrolPrev,
        petrolLimit,
        topCategory: categoryRatios[0] ?? null,
        recentExpenses: expenses.slice(0, 5),
      },
      skills: {
        currentWeek,
        plans: currentPlans,
        completedCount: currentPlans.filter((p) => p.status === "completed").length,
      },
      fitness: {
        today: todayHealth,
        monthlyFitness,
        workoutStreak,
        proteinHitsLast7: recentLogs
          .slice(0, 7)
          .filter((r) => Number(r.protein_g) >= Number(r.protein_target_g)).length,
      },
      hasReviewForCurrentWeek: reviews.some((r) => Number(r.week_number) === currentWeekNumber),
    });
  } catch (err) {
    console.error("Overview GET error:", err);
    return NextResponse.json({ error: "Failed to load overview" }, { status: 500 });
  }
}
