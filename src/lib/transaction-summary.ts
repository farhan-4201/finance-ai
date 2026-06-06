// This is the large-context solution.
// We NEVER send raw transaction rows to the LLM.
// We run SQL aggregations and pass compact summaries.

import { createClient } from "@/lib/supabase/server";

export async function buildTransactionSummary(
  userId: string,
  monthOffset = 0 // 0 = this month, -1 = last month
) {
  const supabase = await createClient();

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1 + monthOffset;

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = new Date(year, month, 0).toISOString().split("T")[0];

  const { data: rows } = await supabase
    .from("transactions")
    .select("category, amount, is_debit, merchant, date")
    .eq("user_id", userId)
    .gte("date", startDate)
    .lte("date", endDate)
    .order("amount", { ascending: false });

  if (!rows || rows.length === 0) return null;

  // Aggregate by category — never send raw rows to LLM
  const byCategory: Record<string, number> = {};
  const byMerchant: Record<string, number> = {};
  let totalSpent = 0;
  let totalIncome = 0;

  for (const row of rows) {
    const amt = Math.abs(row.amount);
    if (row.is_debit) {
      totalSpent += amt;
      byCategory[row.category] = (byCategory[row.category] || 0) + amt;
      byMerchant[row.merchant || row.category] =
        (byMerchant[row.merchant || row.category] || 0) + amt;
    } else {
      totalIncome += amt;
    }
  }

  // Top 5 merchants only
  const topMerchants = Object.entries(byMerchant)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, amount]) => ({ name, amount: +amount.toFixed(2) }));

  return {
    period: { start: startDate, end: endDate },
    total_spent: +totalSpent.toFixed(2),
    total_income: +totalIncome.toFixed(2),
    by_category: Object.fromEntries(
      Object.entries(byCategory).map(([k, v]) => [k, +v.toFixed(2)])
    ),
    top_merchants: topMerchants,
    transaction_count: rows.length,
  };
}
