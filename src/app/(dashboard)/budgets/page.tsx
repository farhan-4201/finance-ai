"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Home, ShoppingCart, Film, Car, BriefcaseMedical,
  Plus, Pencil, AlignJustify, LayoutGrid, BrainCircuit, Zap, Utensils,
  X, Loader2, CheckCircle2, AlertCircle
} from "lucide-react";

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  "Rent & Housing": Home, Housing: Home, Rent: Home,
  Groceries: ShoppingCart, Food: Utensils,
  "Fun & Entertainment": Film, Entertainment: Film,
  Transportation: Car, Transport: Car,
  "Health & Wellness": BriefcaseMedical, Health: BriefcaseMedical,
  Utilities: Zap,
};

const CATEGORY_OPTIONS = [
  "Groceries",
  "Rent & Housing",
  "Transportation",
  "Entertainment",
  "Dining Out",
  "Utilities",
  "Health & Wellness",
  "Shopping",
  "Education",
  "Other",
];

type Budget = {
  id: string;
  category: string;
  monthly_limit: number;
};

export default function BudgetsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [spentByCategory, setSpentByCategory] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editBudget, setEditBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState("");
  const [monthlyLimit, setMonthlyLimit] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: budgetsData } = await supabase
      .from("budgets")
      .select("*")
      .eq("user_id", user.id);

    const now = new Date();
    const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;

    const { data: transactions } = await supabase
      .from("transactions")
      .select("category, amount, is_debit")
      .eq("user_id", user.id)
      .eq("is_debit", true)
      .gte("date", startOfMonth);

    const spent: Record<string, number> = {};
    for (const t of transactions || []) {
      spent[t.category] = (spent[t.category] || 0) + Math.abs(t.amount);
    }

    setBudgets(budgetsData || []);
    setSpentByCategory(spent);
    setLoading(false);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      await fetchData();
    })();
    return () => { mounted = false; };
  }, []);

  const openCreateModal = () => {
    setEditBudget(null);
    setCategory("");
    setMonthlyLimit("");
    setSaveError(null);
    setSaveSuccess(false);
    setShowModal(true);
  };

  const openEditModal = (budget: Budget) => {
    setEditBudget(budget);
    setCategory(budget.category);
    setMonthlyLimit(budget.monthly_limit.toString());
    setSaveError(null);
    setSaveSuccess(false);
    setShowModal(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    if (!category || !monthlyLimit) {
      setSaveError("Please fill in all fields.");
      setSaving(false);
      return;
    }

    const limit = parseFloat(monthlyLimit);
    if (isNaN(limit) || limit <= 0) {
      setSaveError("Please enter a valid monthly limit.");
      setSaving(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSaveError("Not authenticated.");
      setSaving(false);
      return;
    }

    try {
      if (editBudget) {
        // Update existing
        const { error } = await supabase
          .from("budgets")
          .update({ category, monthly_limit: limit })
          .eq("id", editBudget.id);
        if (error) throw error;
      } else {
        // Create new
        const { error } = await supabase
          .from("budgets")
          .insert({ user_id: user.id, category, monthly_limit: limit });
        if (error) throw error;
      }

      setSaveSuccess(true);
      setTimeout(() => {
        setShowModal(false);
        fetchData();
      }, 1500);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : "Failed to save budget");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBudget = async (budgetId: string) => {
    if (!confirm("Are you sure you want to delete this budget?")) return;
    try {
      const { error } = await supabase.from("budgets").delete().eq("id", budgetId);
      if (error) throw error;
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (loading) {
    return (
      <div className="max-w-[1600px] mx-auto flex flex-col gap-8 pb-10">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto flex flex-col gap-8 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Category Budgets</h1>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-800 rounded-lg p-1">
            <button className="p-2 text-slate-400 hover:text-white transition-colors">
              <AlignJustify className="w-5 h-5" />
            </button>
            <button className="p-2 bg-slate-700 text-white rounded-md shadow-sm">
              <LayoutGrid className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {budgets.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 bg-[#1E293B] rounded-2xl border border-slate-700/50 p-10 flex items-center justify-center">
            <p className="text-slate-500 italic text-center">No budgets configured yet. Click Create New Budget to add categories.</p>
          </div>
        ) : (
          budgets.map((budget) => {
            const spent = spentByCategory[budget.category] || 0;
            const pct = budget.monthly_limit > 0 ? Math.round((spent / budget.monthly_limit) * 100) : 0;
            const overBudget = spent > budget.monthly_limit;
            const barColor = pct >= 100 ? "bg-rose-400" : pct >= 80 ? "bg-orange-400" : "bg-emerald-500";
            const statusColor = pct >= 100 ? "text-rose-400" : pct >= 80 ? "text-orange-400" : "text-slate-400";
            const status = pct >= 100
              ? `Over Budget by $${fmt(spent - budget.monthly_limit)}`
              : pct >= 80
              ? "Caution: Approaching limit"
              : "";
            const IconComp = CATEGORY_ICONS[budget.category] ?? ShoppingCart;

            return (
              <div key={budget.id} className="bg-[#1E293B] rounded-2xl p-6 border border-slate-700/50 flex flex-col group hover:border-slate-600 transition-all">
                <div className="flex justify-between items-start mb-6">
                  <div className="bg-[#0F172A] p-3 rounded-xl border border-slate-700/50">
                    <IconComp className="w-6 h-6 text-emerald-500" />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(budget)}
                      className="text-slate-500 hover:text-white transition-colors"
                      title="Edit budget"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteBudget(budget.id)}
                      className="text-slate-500 hover:text-rose-400 transition-colors"
                      title="Delete budget"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h2 className="text-xl font-bold text-white mb-2">{budget.category}</h2>
                <div className="flex justify-between items-end mb-4">
                  <div>
                    <span className="text-xl font-bold text-white">${fmt(spent)}</span>
                    <span className="text-sm text-slate-400 ml-1">of ${fmt(budget.monthly_limit)}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-300">{Math.min(pct, 999)}%</span>
                </div>
                <div className="w-full bg-[#0F172A] rounded-full h-3 mb-4">
                  <div
                    className={`h-3 rounded-full ${barColor}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
                <div className={`text-xs font-semibold italic mt-auto ${statusColor}`}>
                  {status || <span className="text-slate-600">On track</span>}
                </div>
              </div>
            );
          })
        )}

        {/* Create New Budget */}
        <button
          onClick={openCreateModal}
          className="bg-transparent border-2 border-dashed border-slate-700 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-slate-800/30 transition-colors group"
        >
          <div className="bg-slate-800 p-4 rounded-full text-slate-400 group-hover:text-white group-hover:bg-slate-700 transition-all mb-4">
            <Plus className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white mb-1">Create New Budget</h2>
          <p className="text-sm text-slate-500">Add a category to track</p>
        </button>
      </div>

      {/* AI Smart Recommendation */}
      <div className="bg-[#1E293B] rounded-2xl p-6 border border-emerald-500/30 flex flex-col md:flex-row items-center gap-6 shadow-lg shadow-emerald-500/5">
        <div className="bg-sky-500 rounded-2xl p-4 flex-shrink-0">
          <BrainCircuit className="w-8 h-8 text-[#0F172A]" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-white mb-1">AI Smart Recommendation</h3>
          <p className="text-slate-300 text-sm leading-relaxed">
            Ask the FinanceAI chat assistant for personalized budget optimization tips based on your real spending patterns this month.
          </p>
        </div>
        <button
          onClick={() => router.push("/chat")}
          className="bg-transparent border border-slate-600 hover:border-slate-400 hover:bg-slate-800 text-white font-semibold py-3 px-6 rounded-xl transition-all whitespace-nowrap"
        >
          Ask FinanceAI
        </button>
      </div>

      {/* Budget Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1E293B] rounded-2xl border border-slate-700/50 w-full max-w-md shadow-2xl">
            <div className="p-6 border-b border-slate-700/50 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">
                {editBudget ? "Edit Budget" : "Create New Budget"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Category</label>
                {editBudget ? (
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Enter category name"
                    className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  />
                ) : (
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                  >
                    <option value="">Select a category</option>
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Monthly Limit ($)</label>
                <input
                  type="number"
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(e.target.value)}
                  placeholder="e.g. 500"
                  step="0.01"
                  min="0"
                  className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>

              {saveError && (
                <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {saveError}
                </div>
              )}

              {saveSuccess && (
                <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-3 rounded-lg text-sm">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  Budget {editBudget ? "updated" : "created"} successfully!
                </div>
              )}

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
                  disabled={saving}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed text-[#0F172A] px-4 py-2.5 rounded-lg font-bold transition-all flex items-center justify-center gap-2"
                >
                  {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : (editBudget ? "Update" : "Create")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}