"use client";

import React from "react";

export default function UploadCSV() {
  return (
    <div className="p-4 bg-[#1E293B] rounded-xl border border-slate-700/50">
      <h3 className="text-lg font-semibold text-white">Upload CSV</h3>
      <input type="file" accept=".csv" className="mt-2 text-white" />
    </div>
  );
}
