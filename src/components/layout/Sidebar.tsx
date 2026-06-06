"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, ReceiptText, Wallet,
  FileText, Settings, WalletCards, LogOut
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface SidebarProps {
  displayName: string;
  initials: string;
  email: string;
}

export default function Sidebar({ displayName, initials, email }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Transactions", href: "/transactions", icon: ReceiptText },
    { name: "Budgets", href: "/budgets", icon: Wallet },
    { name: "Receipts", href: "/receipts", icon: FileText },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="w-64 bg-[#0F172A] min-h-screen border-r border-slate-800 flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="p-6 pb-8">
        <div className="flex items-center gap-3">
          <img
            src="/FinanceAI_logo.png"
            alt="FinanceAI Logo"
            className="h-10 w-10 rounded-lg shadow-lg shadow-emerald-500/20 object-contain"
          />
          <div>
            <h1 className="font-bold text-xl text-white tracking-tight">FinanceAI</h1>
            <p className="text-xs text-slate-400">AI-Powered Insights</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/50"
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? "text-white" : "text-slate-400"}`} />
              <span className="font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Profile + Logout */}
      <div className="p-4 border-t border-slate-800 flex items-center gap-3">
        <div className="h-9 w-9 rounded-full bg-emerald-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0 shadow-md shadow-emerald-600/20">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-white truncate">{displayName}</div>
          <div className="text-xs text-slate-500 truncate">{email}</div>
        </div>
        <button
          onClick={handleLogout}
          title="Sign out"
          className="text-slate-500 hover:text-rose-400 transition-colors flex-shrink-0"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
