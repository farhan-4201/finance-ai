"use client";

import React, { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Calendar, Tag, DollarSign, Landmark,
  ShoppingCart, Briefcase, Coffee, Fuel,
  Zap, Dumbbell, ShoppingBag, Plus, X, Loader2
} from "lucide-react";

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Groceries: ShoppingCart, Income: Briefcase, "Dining Out": Coffee,
  Dining: Coffee, Transport: Fuel, Transportation: Fuel,
  Utilities: Zap, Health: Dumbbell,
};

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  Groceries: "bg-blue-500/10 text-blue-400",
  Income: "bg-emerald-500/10 text-emerald-400",
  "Dining Out": "bg-orange-500/10 text-orange-400",
  Dining: "bg-orange-500/10 text-orange-400",
  Transport: "bg-blue-500/10 text-blue-400",
  Transportation: "bg-blue-500/10 text-blue-400",
  Utilities: "bg-orange-500/10 text-orange-400",
  Health: "bg-teal-500/10 text-teal-400",
};

type Transaction = {
  id: string;
  date: string;
  merchant: string;
  description: string;
  category: string;
  amount: number;
  is_debit: boolean;
};

export default function TransactionsPage() {
  const supabase = createClient();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Add transaction form state
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formMerchant, setFormMerchant] = useState("");
  const [formCategory, setFormCategory] = useState("Groceries");
  const [formAmount, setFormAmount] = useState("");
  const [formType, setFormType] = useState<"debit" | "credit">("debit");
  const [saving, setSaving] = useState(false);

  // Active filter state
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const CATEGORIES = [
    "Groceries", "Dining Out", "Transport", "Utilities",
    "Health", "Entertainment", "Shopping", "Income", "Other",
  ];

  const fetchTransactions = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const query = supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false })
      .limit(50);

    const { data } = await query;
    setTransactions(data || []);
    setLoading(false);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      await fetchTransactions();
    })();
    return () => { mounted = false; };
  }, []);

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const amount = parseFloat(formAmount);
    if (isNaN(amount) || amount <= 0) {
      setSaving(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("transactions").insert({
      user_id: user.id,
      date: formDate,
      merchant: formMerchant || "Manual Entry",
      description: formMerchant || "Manual Entry",
      category: formCategory,
      amount: amount,
      is_debit: formType === "debit",
      source: "manual",
    });

    if (!error) {
      setShowModal(false);
      setFormMerchant("");
      setFormAmount("");
      fetchTransactions();
    }
    setSaving(false);
  };

  const getFilteredTransactions = () => {
    if (!activeFilter) return transactions;
    if (activeFilter === "income") return transactions.filter((t) => !t.is_debit);
    return transactions.filter((t) => t.category === activeFilter);
  };

  const filtered = getFilteredTransactions();

  if (loading) {
    return (
      <div className="max-w-[1600px] mx-auto h-full flex flex-col gap-8 relative">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto h-full flex flex-col gap-8 relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Transactions</h1>
          <p className="text-slate-400">
            {transactions.length > 0
              ? `Showing ${filtered.length} of ${transactions.length} transactions`
              : "No transactions yet — upload a CSV to get started"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { icon: Calendar, label: "Date", filter: null },
            { icon: Tag, label: "Income", filter: "income" },
            { icon: DollarSign, label: "Amount", filter: null },
            { icon: Landmark, label: "Category", filter: null },
          ].map(({ icon: Icon, label, filter }) => (
            <button
              key={label}
              onClick={() => setActiveFilter(activeFilter === filter ? null : filter)}
              className={`flex items-center gap-2 border px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeFilter === filter
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-[#1E293B] border-slate-700 hover:bg-slate-800 text-slate-300"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#1E293B] rounded-xl border border-slate-700/50 flex-1 flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="py-5 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
                <th className="py-5 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Merchant</th>
                <th className="py-5 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider">Category</th>
                <th className="py-5 px-6 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center text-slate-500 italic">
                    {activeFilter
                      ? "No transactions match the selected filter."
                      : "No transactions found. Upload a CSV from the Dashboard to import your data."}
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const isIncome = !tx.is_debit;
                  const IconComp = CATEGORY_ICONS[tx.category] ?? ShoppingBag;
                  const badgeColor = CATEGORY_BADGE_COLORS[tx.category] ?? "bg-slate-700 text-slate-300";
                  return (
                    <tr key={tx.id} className="border-b border-slate-700/50 hover:bg-slate-800/30 transition-colors">
                      <td className="py-4 px-6 text-slate-300 font-medium">
                        {new Date(tx.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="bg-slate-800 p-2 rounded-full text-emerald-500">
                            <IconComp className="w-4 h-4" />
                          </div>
                          <span className="font-bold text-white">{tx.merchant || tx.description}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 rounded text-xs font-bold ${badgeColor}`}>
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className={`font-bold text-lg ${isIncome ? "text-emerald-500" : "text-white"}`}>
                          {isIncome ? "+" : "-"}${Math.abs(tx.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-slate-700/50 flex items-center justify-between mt-auto">
          <span className="text-xs text-slate-400 font-medium">
            Showing {filtered.length} transaction{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Floating Add Button */}
      <div className="fixed bottom-8 right-8">
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-[#0F172A] px-6 py-3 rounded-full font-bold shadow-lg shadow-emerald-500/20 transition-all hover:-translate-y-1"
        >
          <Plus className="w-5 h-5" /> Add Transaction
        </button>
      </div>

      {/* Add Transaction Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1E293B] rounded-2xl border border-slate-700/50 w-full max-w-md shadow-2xl">
            <div className="p-6 border-b border-slate-700/50 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">Add Transaction</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Date</label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Merchant / Description</label>
                <input
                  type="text"
                  value={formMerchant}
                  onChange={(e) => setFormMerchant(e.target.value)}
                  placeholder="e.g. Starbucks"
                  className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Category</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Type</label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setFormType("debit")}
                    className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-all ${
                      formType === "debit"
                        ? "bg-rose-500/20 border border-rose-500/40 text-rose-400"
                        : "bg-[#0F172A] border border-slate-700 text-slate-400 hover:text-white"
                    }`}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType("credit")}
                    className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-all ${
                      formType === "credit"
                        ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-400"
                        : "bg-[#0F172A] border border-slate-700 text-slate-400 hover:text-white"
                    }`}
                  >
                    Income
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Amount ($)</label>
                <input
                  type="number"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  required
                  className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !formAmount}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed text-[#0F172A] px-4 py-2.5 rounded-lg font-bold transition-all flex items-center justify-center gap-2"
                >
                  {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Adding...</> : "Add Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}