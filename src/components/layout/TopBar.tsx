"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, HelpCircle, X, Search } from "lucide-react";

interface TopBarProps {
  displayName: string;
  initials: string;
}

export default function TopBar({ displayName, initials }: TopBarProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/transactions?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const notifications = [
    { id: 1, text: "Upload your first CSV to start tracking expenses", time: "Just now", read: false },
    { id: 2, text: "Set up budgets to track your spending limits", time: "2 hours ago", read: false },
  ];

  return (
    <div className="h-20 bg-[#0F172A] border-b border-slate-800/60 flex items-center px-8 justify-between sticky top-0 z-10">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex-1 max-w-xl">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-500 group-focus-within:text-emerald-500 transition-colors" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-slate-700 rounded-xl leading-5 bg-[#1E293B] text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm transition-all shadow-sm"
            placeholder="Search transactions, merchants, categories..."
          />
        </div>
      </form>

      {/* Right Icons & Profile */}
      <div className="flex items-center gap-6 ml-4">
        <div className="flex items-center gap-4 text-slate-400">
          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="hover:text-white transition-colors relative"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute -top-0.5 -right-0.5 block h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-[#0F172A]" />
            </button>

            {showNotifications && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                <div className="absolute right-0 mt-3 w-80 bg-[#1E293B] border border-slate-700/50 rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="p-4 border-b border-slate-700/50 flex items-center justify-between">
                    <h3 className="font-bold text-white text-sm">Notifications</h3>
                    <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 text-sm">No notifications</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`p-4 border-b border-slate-700/50 hover:bg-slate-800/30 cursor-pointer transition-colors ${!n.read ? "bg-emerald-500/5" : ""}`}>
                          <p className="text-sm text-slate-200">{n.text}</p>
                          <p className="text-xs text-slate-500 mt-1">{n.time}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => router.push("/chat")}
            className="hover:text-white transition-colors"
            title="AI Assistant"
          >
            <HelpCircle className="h-5 w-5" />
          </button>
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-3 pl-6 border-l border-slate-700/50">
          <div
            className="h-9 w-9 rounded-full bg-emerald-600 flex items-center justify-center text-sm font-bold text-white shadow-md shadow-emerald-600/20 ring-2 ring-transparent hover:ring-emerald-500/50 transition-all cursor-pointer"
            title={displayName}
          >
            {initials}
          </div>
          <div className="hidden md:block">
            <div className="text-sm font-semibold text-white">{displayName}</div>
            <div className="text-xs text-slate-400">Premium User</div>
          </div>
        </div>
      </div>
    </div>
  );
}