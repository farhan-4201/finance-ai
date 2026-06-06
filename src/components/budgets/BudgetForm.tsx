"use client";

import React from "react";

export default function BudgetForm() {
  return (
    <div className="p-4 bg-[#1E293B] rounded-xl border border-slate-700/50 mt-4">
      <h3 className="text-lg font-semibold text-white mb-2">Create Budget</h3>
      <button className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded">Save</button>
    </div>
  );
}
