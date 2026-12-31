import { NextRequest, NextResponse } from "next/server";
import {
  getDb,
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
  getMonthKey,
  getPreviousMonthKey,
} from "@/lib/dates";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const month = req.nextUrl.searchParams.get("month") || getMonthKey();
    const prevMonth = getPreviousMonthKey(month);

    const [
      settings,
      categories,
      expenses,
      prevExpenses,
      income,
      prevIncome,
      plans,
      monthlyFitness,
      reviews,
      healthLogsRes,
    ] = await Promise.all([
      getSettings(),
      listCategories(),
      listExpenses(month),
      prevMonth !== month ? listExpenses(prevMonth) : Promise.resolve([]),
      listIncome(month),
      prevMonth !== month ? listIncome(prevMonth) : Promise.resolve([]),
      listWeeklyPlans(month),
      getOrCreateMonthlyFitness(month),
      listWeeklyReviews(month),
      db.execute({
        sql: `SELECT date, protein_g, protein_target_g, water_liters, sleep_hours, weight_kg, workout_done
              FROM daily_health_logs
              WHERE substr(date, 1, 7) = ?
              ORDER BY date ASC`,
        args: [month],
      }),
    ]);

    const weeks = getCalendarWeeksForMonth(month);

    const totalSpent = expenses.reduce((s, e) => s + Number(e.amount_inr), 0);
    const prevTotalSpent = prevExpenses.reduce((s, e) => s + Number(e.amount_inr), 0);
    const totalIncome = income.reduce((s, i) => s + Number(i.amount_inr), 0);
    const prevTotalIncome = prevIncome.reduce((s, i) => s + Number(i.amount_inr), 0);
    const netSavings = totalIncome - totalSpent;
    const prevNetSavings = prevTotalIncome - prevTotalSpent;
    const totalBudget = categories.reduce((s, c) => s + Number(c.monthly_limit), 0);

    const fixedSpent = expenses
      .filter((e) => categories.find((c) => c.id === e.category_id)?.kind === "fixed")
      .reduce((s, e) => s + Number(e.amount_inr), 0);
    const variableSpent = totalSpent - fixedSpent;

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

    const categoryBreakdown = categories.map((c) => {
      const limit = Number(c.monthly_limit);
      const spent = spentByCat.get(c.id) ?? 0;
      const prevSpent = prevSpentByCat.get(c.id) ?? 0;
      const pctOfLimit = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const momDeltaPct =
        prevSpent > 0 ? Math.round(((spent - prevSpent) / prevSpent) * 100) : null;
      return {
        id: c.id,
        name: c.name,
        kind: c.kind,
        limit,
        spent,
        prevSpent,
        pctOfLimit,
        momDeltaPct,
        overBudget: limit > 0 && spent > limit,
      };
    });

    const proofEligible = expenses.filter(
      (e) => e.proof_status === "verified" || e.proof_status === "pending"
    );
    const verifiedProofs = proofEligible.filter((e) => e.proof_status === "verified").length;

    const topExpenses = [...expenses]
      .sort((a, b) => Number(b.amount_inr) - Number(a.amount_inr))
      .slice(0, 5);

    const routedSkillSpend = expenses
      .filter((e) => e.source_branch === "skill_board")
      .reduce((s, e) => s + Number(e.amount_inr), 0);
    const routedDietSpend = expenses
      .filter((e) => e.source_branch === "diet_fitness")
      .reduce((s, e) => s + Number(e.amount_inr), 0);

    const totalTargetSessions = plans.reduce((s, p) => s + Number(p.target_sessions), 0);
    const totalCompletedSessions = plans.reduce((s, p) => s + Number(p.completed_sessions), 0);
    const skillCompletionPct =
      totalTargetSessions > 0
        ? Math.min(100, Math.round((totalCompletedSessions / totalTargetSessions) * 100))
        : 0;

    const weeklySummary = weeks.map((w) => {
      const wp = plans.filter((p) => Number(p.week_number) === w.weekNumber);
      const rev = reviews.find((r) => Number(r.week_number) === w.weekNumber) ?? null;
      return {
        weekNumber: w.weekNumber,
        label: w.label,
        plans: wp,
        review: rev,
      };
    });

    const healthLogs = healthLogsRes.rows as unknown as Array<{
      date: string;
      protein_g: number;
      protein_target_g: number;
      water_liters: number;
      sleep_hours: number;
      weight_kg: number | null;
      workout_done: number;
    }>;

    const loggedDays = healthLogs.length;
    const proteinHitDays = healthLogs.filter(
      (h) => Number(h.protein_g) >= Number(h.protein_target_g)
    ).length;
    const proteinHitPct = loggedDays > 0 ? Math.round((proteinHitDays / loggedDays) * 100) : 0;
    const avgProtein =
      loggedDays > 0
        ? Math.round(healthLogs.reduce((s, h) => s + Number(h.protein_g), 0) / loggedDays)
        : 0;
    const avgWater =
      loggedDays > 0
        ? Number((healthLogs.reduce((s, h) => s + Number(h.water_liters), 0) / loggedDays).toFixed(1))
        : 0;
    const avgSleep =
      loggedDays > 0
        ? Number((healthLogs.reduce((s, h) => s + Number(h.sleep_hours), 0) / loggedDays).toFixed(1))
        : 0;
    const workoutDays = healthLogs.filter((h) => Number(h.workout_done) === 1).length;

    let longestStreak = 0;
    let currentStreak = 0;
    for (const h of healthLogs) {
      if (Number(h.workout_done) === 1) {
        currentStreak += 1;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }

    const weightEntries = healthLogs.filter((h) => h.weight_kg !== null);
    const startWeight = weightEntries.length > 0 ? weightEntries[0].weight_kg : null;
    const endWeight =
      weightEntries.length > 0 ? weightEntries[weightEntries.length - 1].weight_kg : null;

    const budgetScore =
      totalBudget > 0
        ? Math.max(
            0,
            Math.min(100, Math.round(100 - (Math.max(0, totalSpent - totalBudget) / totalBudget) * 100))
          )
        : 80;
    const reviewScore =
      weeks.length > 0 ? Math.min(100, Math.round((reviews.length / weeks.length) * 100)) : 0;

    const consistencyScore = Math.round(
      budgetScore * 0.3 +
        skillCompletionPct * 0.3 +
        proteinHitPct * 0.25 +
        reviewScore * 0.15
    );

    const petrolRow = categoryBreakdown.find((c) => c.name.toLowerCase().includes("petrol")) ?? null;

    return NextResponse.json({
      month,
      prevMonth,
      settings,
      consistency: {
        score: consistencyScore,
        budgetScore,
        skillScore: skillCompletionPct,
        proteinScore: proteinHitPct,
        reviewScore,
      },
      finance: {
        totalIncome,
        prevTotalIncome,
        totalSpent,
        prevTotalSpent,
        netSavings,
        prevNetSavings,
        totalBudget,
        fixedSpent,
        variableSpent,
        routedSkillSpend,
        routedDietSpend,
        petrol: petrolRow,
        proofAudit: {
          verified: verifiedProofs,
          totalRequired: proofEligible.length,
        },
        categoryBreakdown,
        topExpenses,
      },
      skills: {
        totalTargetSessions,
        totalCompletedSessions,
        completionPct: skillCompletionPct,
        weeklySummary,
      },
      fitness: {
        monthlyFitness,
        loggedDays,
        proteinHitDays,
        proteinHitPct,
        avgProtein,
        avgWater,
        avgSleep,
        workoutDays,
        longestStreak,
        startWeight,
        endWeight,
      },
      reviews,
    });
  } catch (err) {
    console.error("Recap GET error:", err);
    return NextResponse.json({ error: "Failed to build monthly recap" }, { status: 500 });
  }
}
