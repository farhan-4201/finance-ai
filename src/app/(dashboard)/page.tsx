import React from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ChatPanel from "@/components/chat/ChatPanel";
import FileUpload from "@/components/dashboard/FileUpload";
import { 
  ShoppingBag, Utensils, Car, Tv, Landmark,
  MoreHorizontal, PlusCircle
} from "lucide-react";

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  "Food": <Utensils className="w-5 h-5" />,
  "Groceries": <ShoppingBag className="w-5 h-5" />,
  "Transport": <Car className="w-5 h-5" />,
  "Transportation": <Car className="w-5 h-5" />,
  "Entertainment": <Tv className="w-5 h-5" />,
  "Income": <Landmark className="w-5 h-5" />,
};

const BAR_COLORS = ["bg-blue-400", "bg-emerald-400", "bg-orange-400", "bg-purple-400", "bg-pink-400"];

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id;
  const displayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  // Fetch recent transactions
  const { data: transactions } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .limit(5);

  // Fetch this month's transactions for aggregation
  const now = new Date();
  const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const { data: monthlyTxns } = await supabase
    .from("transactions")
    .select("amount, is_debit, category")
    .eq("user_id", userId)
    .gte("date", startOfMonth);

  // Fetch budgets
  const { data: budgets } = await supabase
    .from("budgets")
    .select("*")
    .eq("user_id", userId);

  // Compute metrics
  let totalSpent = 0;
  let totalIncome = 0;
  const byCategory: Record<string, number> = {};

  for (const t of monthlyTxns || []) {
    const amt = Math.abs(t.amount);
    if (t.is_debit) {
      totalSpent += amt;
      byCategory[t.category] = (byCategory[t.category] || 0) + amt;
    } else {
      totalIncome += amt;
    }
  }

  const topCategories = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  const maxCategorySpend = topCategories[0]?.[1] || 1;

  const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="max-w-[1600px] mx-auto">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ── Left Column ── */}
        <div className="xl:col-span-2 flex flex-col gap-6">

          {/* Financial Overview */}
          <div>
            <h2 className="text-xl font-bold text-white mb-4">Financial Overview</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="bg-[#1E293B] rounded-xl p-5 border border-slate-700/50 flex flex-col gap-1">
                <span className="text-slate-400 text-sm font-medium">Month Spent</span>
                <span className="text-2xl font-bold text-white">${fmt(totalSpent)}</span>
              </div>
              <div className="bg-[#1E293B] rounded-xl p-5 border border-slate-700/50 flex flex-col gap-1">
                <span className="text-slate-400 text-sm font-medium">Income</span>
                <span className="text-2xl font-bold text-emerald-400">${fmt(totalIncome)}</span>
              </div>
              <div className="bg-[#1E293B] rounded-xl p-5 border border-slate-700/50 flex flex-col gap-1">
                <span className="text-slate-400 text-sm font-medium">Transactions</span>
                <span className="text-2xl font-bold text-white">{monthlyTxns?.length ?? 0}</span>
              </div>
            </div>
          </div>

          {/* Spending by Category */}
          <div className="bg-[#1E293B] rounded-xl p-6 border border-slate-700/50">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-white">Spending by Category</h3>
              <button className="text-slate-400 hover:text-white"><MoreHorizontal className="w-5 h-5" /></button>
            </div>
            {topCategories.length === 0 ? (
              <p className="text-slate-500 text-sm italic">No spending data this month yet. Upload a CSV to get started.</p>
            ) : (
              <div className="space-y-6">
                {topCategories.map(([cat, amt], i) => (
                  <div key={cat}>
                    <div className="flex justify-between text-sm font-medium mb-2">
                      <span className="text-white">{cat}</span>
                      <span className="text-white">${fmt(amt)}</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2">
                      <div
                        className={`${BAR_COLORS[i % BAR_COLORS.length]} h-2 rounded-full transition-all`}
                        style={{ width: `${Math.min((amt / maxCategorySpend) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Chat Panel */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <h3 className="text-sm font-semibold text-slate-300">Ask FinanceAI</h3>
            </div>
            <ChatPanel />
          </div>
        </div>

        {/* ── Right Column ── */}
        <div className="flex flex-col gap-6">

          {/* Budget Tracker */}
          {budgets && budgets.length > 0 ? (
            <div className="bg-[#1E293B] rounded-xl p-6 border border-slate-700/50">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-white">Budget Tracker</h3>
                <Link href="/budgets">
                  <PlusCircle className="text-emerald-500 w-5 h-5 cursor-pointer hover:scale-110 transition-transform" />
                </Link>
              </div>
              <div className="space-y-6">
                {budgets.map((b) => {
                  const spent = byCategory[b.category] || 0;
                  const pct = Math.min(Math.round((spent / b.monthly_limit) * 100), 100);
                  const overBudget = spent > b.monthly_limit;
                  const barColor = pct >= 95 ? "bg-rose-500" : pct >= 80 ? "bg-orange-400" : "bg-emerald-500";
                  return (
                    <div key={b.id}>
                      <div className="flex justify-between text-sm font-medium mb-1">
                        <span className="text-slate-300 uppercase text-xs tracking-wider">{b.category}</span>
                        <span className={overBudget ? "text-rose-400" : "text-white"}>{pct}%</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2 mb-1">
                        <div className={`${barColor} h-2 rounded-full`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>${fmt(spent)} / ${fmt(b.monthly_limit)}</span>
                        <span className={overBudget ? "text-rose-400" : "text-slate-400"}>
                          {overBudget ? `$${fmt(spent - b.monthly_limit)} over` : `$${fmt(b.monthly_limit - spent)} left`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <Link href="/budgets" className="bg-transparent border border-dashed border-slate-600 rounded-xl p-6 flex items-center justify-between cursor-pointer hover:bg-slate-800/30 transition-colors">
              <h3 className="text-sm font-semibold text-slate-400">No budgets set — create one in Budgets</h3>
              <PlusCircle className="text-emerald-500 w-5 h-5" />
            </Link>
          )}

          {/* Recent Transactions */}
          <div className="bg-[#1E293B] rounded-xl p-6 border border-slate-700/50">
            <h3 className="text-lg font-bold text-white mb-6">Recent Transactions</h3>
            {!transactions || transactions.length === 0 ? (
              <p className="text-slate-500 text-sm italic">No transactions yet. Upload a CSV file to get started.</p>
            ) : (
              <div className="space-y-5">
                {transactions.map((tx) => {
                  const isIncome = !tx.is_debit;
                  const Icon = CATEGORY_ICONS[tx.category] ?? <ShoppingBag className="w-5 h-5" />;
                  return (
                    <div key={tx.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`p-2.5 rounded-full ${isIncome ? "bg-emerald-500/20 text-emerald-500" : "bg-slate-800 text-slate-300"}`}>
                          {Icon}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white">{tx.merchant || tx.description}</div>
                          <div className="text-xs text-slate-400">{tx.category}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-sm font-bold ${isIncome ? "text-emerald-500" : "text-white"}`}>
                          {isIncome ? "+" : "-"}${Math.abs(tx.amount).toFixed(2)}
                        </div>
                        <div className="text-xs text-slate-500">{new Date(tx.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upload Drop Zone */}
          <FileUpload />

        </div>
      </div>
    </div>
  );
}
