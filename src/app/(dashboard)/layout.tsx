import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/layout/Sidebar";
import TopBar from "@/components/layout/TopBar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const rawName = user.user_metadata?.full_name || user.email?.split("@")[0] || "User";
  const displayName = rawName as string;
  const initials = displayName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const email = user.email ?? "";

  return (
    <div className="flex min-h-screen bg-[#0F172A] text-white">
      <Sidebar displayName={displayName} initials={initials} email={email} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar displayName={displayName} initials={initials} />
        <main className="flex-1 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
