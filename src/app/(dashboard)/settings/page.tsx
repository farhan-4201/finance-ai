"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  User,
  Bell,
  BrainCircuit,
  CreditCard,
  LogOut,
  ChevronRight,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();

  // Profile form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Active section
  const [activeSection, setActiveSection] = useState("profile");

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileError(null);
    setProfileSuccess(false);

    try {
      const { error } = await supabase.auth.updateUser({
        email: email || undefined,
        data: { full_name: `${firstName} ${lastName}`.trim() },
      });
      if (error) throw error;
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSaving(true);
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      setPasswordSaving(false);
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      setPasswordSaving(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;
      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const sections = [
    { id: "profile", label: "Profile & Account", icon: User },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "ai", label: "AI Preferences", icon: BrainCircuit },
    { id: "billing", label: "Billing & Plan", icon: CreditCard },
  ];

  return (
    <div className="max-w-[1200px] mx-auto h-full flex flex-col gap-8 pb-10">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-1">Settings</h1>
        <p className="text-slate-400">Manage your account preferences and configurations.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Settings Navigation (Left Sidebar on Desktop) */}
        <div className="lg:col-span-1 flex flex-col gap-2">
          {sections.map((section) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex items-center justify-between p-4 rounded-xl transition-all ${
                  isActive
                    ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold"
                    : "hover:bg-[#1E293B] border border-transparent hover:border-slate-700/50 text-slate-300 font-medium group"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5" />
                  <span>{section.label}</span>
                </div>
                <ChevronRight className={`w-4 h-4 ${isActive ? "text-emerald-400" : "opacity-0 group-hover:opacity-100 transition-opacity text-slate-500"}`} />
              </button>
            );
          })}

          <div className="mt-8">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-2 text-rose-500 hover:text-rose-400 font-medium transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Log out</span>
            </button>
          </div>
        </div>

        {/* Settings Content (Right Side) */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {activeSection === "profile" && (
            <>
              {/* Profile Card */}
              <div className="bg-[#1E293B] rounded-2xl border border-slate-700/50 overflow-hidden">
                <div className="p-6 border-b border-slate-700/50">
                  <h2 className="text-xl font-bold text-white">Profile Information</h2>
                  <p className="text-sm text-slate-400 mt-1">Update your account profile information and email address.</p>
                </div>

                <form onSubmit={handleSaveProfile}>
                  <div className="p-6 space-y-6">
                    {/* Avatar section */}
                    <div className="flex items-center gap-6">
                      <div className="w-20 h-20 rounded-full bg-slate-700 flex items-center justify-center text-2xl font-bold text-white shadow-md ring-4 ring-[#0F172A]">
                        <User className="w-8 h-8 text-slate-400" />
                      </div>
                      <div>
                        <button
                          type="button"
                          className="bg-[#0F172A] hover:bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors mb-2"
                        >
                          Change Avatar
                        </button>
                        <p className="text-xs text-slate-500">JPG, GIF or PNG. Max size of 800K</p>
                      </div>
                    </div>

                    {/* Form fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">First Name</label>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Enter your first name"
                          className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">Last Name</label>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Enter your last name"
                          className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-400 mb-2">Email Address</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Enter your email address"
                          className="w-full bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                        />
                      </div>
                    </div>

                    {profileError && (
                      <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        {profileError}
                      </div>
                    )}

                    {profileSuccess && (
                      <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-3 rounded-lg text-sm">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        Profile updated successfully.
                      </div>
                    )}
                  </div>

                  <div className="bg-slate-800/30 p-6 border-t border-slate-700/50 flex justify-end">
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed text-[#0F172A] px-6 py-2.5 rounded-lg font-bold shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
                    >
                      {profileSaving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : "Save Changes"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Password Card */}
              <div className="bg-[#1E293B] rounded-2xl border border-slate-700/50 overflow-hidden">
                <div className="p-6 border-b border-slate-700/50">
                  <h2 className="text-xl font-bold text-white">Update Password</h2>
                  <p className="text-sm text-slate-400 mt-1">Ensure your account is using a long, random password to stay secure.</p>
                </div>

                <form onSubmit={handleUpdatePassword}>
                  <div className="p-6 space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">Current Password</label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full md:w-2/3 bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">New Password</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full md:w-2/3 bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-400 mb-2">Confirm Password</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm new password"
                        className="w-full md:w-2/3 bg-[#0F172A] border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                      />
                    </div>

                    {passwordError && (
                      <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        {passwordError}
                      </div>
                    )}

                    {passwordSuccess && (
                      <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-3 rounded-lg text-sm">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        Password updated successfully.
                      </div>
                    )}
                  </div>

                  <div className="bg-slate-800/30 p-6 border-t border-slate-700/50 flex justify-end">
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="bg-[#0F172A] hover:bg-slate-800 border border-slate-700 text-white px-6 py-2.5 rounded-lg font-bold transition-all flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {passwordSaving ? <><Loader2 className="w-4 h-4 animate-spin" /> Updating...</> : "Update Password"}
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}

          {activeSection === "notifications" && (
            <div className="bg-[#1E293B] rounded-2xl border border-slate-700/50 p-6 text-center">
              <Bell className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Notification Preferences</h3>
              <p className="text-slate-400">Configure your notification settings here. Coming soon.</p>
            </div>
          )}

          {activeSection === "ai" && (
            <div className="bg-[#1E293B] rounded-2xl border border-slate-700/50 p-6 text-center">
              <BrainCircuit className="w-12 h-12 text-slate-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">AI Preferences</h3>
              <p className="text-slate-400">Customize how FinanceAI interacts with you. Coming soon.</p>
            </div>
          )}

          {activeSection === "billing" && (
            <div className="bg-[#1E293B] rounded-2xl border border-slate-700/50 overflow-hidden">
              <div className="p-6 border-b border-slate-700/50">
                <h2 className="text-xl font-bold text-white">Billing & Plan</h2>
                <p className="text-sm text-slate-400 mt-1">Manage your subscription and billing details.</p>
              </div>
              <div className="p-6">
                <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50 mb-6">
                  <h3 className="text-lg font-bold text-white mb-2">Current Plan: Free</h3>
                  <p className="text-slate-400 text-sm mb-4">
                    Upgrade to Pro for unlimited AI queries, advanced analytics, and priority support.
                  </p>
                  <button className="bg-emerald-500 hover:bg-emerald-600 text-[#0F172A] px-6 py-2.5 rounded-lg font-bold shadow-lg shadow-emerald-500/20 transition-all">
                    Upgrade to Pro
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}