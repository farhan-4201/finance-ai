"use client";

import React from "react";

export default function ChatInput() {
  return (
    <div className="p-2">
      <input type="text" placeholder="Type a message..." className="bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2 w-full text-white" />
    </div>
  );
}
