"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  CloudUpload,
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileUp
} from "lucide-react";

type ReceiptStatus = "verified" | "pending" | "rejected";

type Receipt = {
  id: number;
  merchant: string;
  date: string;
  amount: number;
  status: string;
  image?: string;
};

const STATUS_STYLES: Record<string, string> = {
  verified: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  pending: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  rejected: "bg-rose-500/10 text-rose-400 border-rose-500/20",
};

export default function ReceiptsPage() {
  const router = useRouter();
  const supabase = createClient();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [uploadMessage, setUploadMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch receipts from the transactions table
  React.useEffect(() => {
    let mounted = true;
    const fetchReceipts = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: transactions } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(20);

      if (mounted) {
        setReceipts(
          (transactions || []).map((tx, idx) => ({
            id: idx + 1,
            merchant: tx.merchant || tx.description || "Unknown",
            date: tx.date,
            amount: Math.abs(tx.amount),
            status: tx.is_debit ? "verified" : "pending",
          }))
        );
        setLoading(false);
      }
    };
    fetchReceipts();
    return () => { mounted = false; };
  }, []);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(file.name);
    if (!isImage) {
      setUploadStatus("error");
      setUploadMessage("Please upload an image file (JPG, PNG, WEBP).");
      return;
    }

    setUploadStatus("uploading");
    setUploadMessage("");

    try {
      // Convert to base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          resolve(result.split(",")[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Extract receipt data from this image",
          imageBase64: base64,
          history: [],
        }),
      });

      if (!res.ok) throw new Error("Failed to process receipt");

      setUploadStatus("success");
      setUploadMessage("Receipt uploaded and processed! Refreshing data...");
      setTimeout(() => {
        setUploadStatus("idle");
        setUploadMessage("");
        router.refresh();
      }, 2000);
    } catch {
      setUploadStatus("error");
      setUploadMessage("Failed to process receipt image. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1600px] mx-auto h-full flex flex-col gap-8">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto h-full flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Receipt Management</h1>
          <p className="text-slate-400">Manage and verify your scanned financial documents.</p>
        </div>
        <div className="flex items-center gap-3">
          {uploadStatus === "success" ? (
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-2.5 rounded-lg text-sm font-medium">
              <CheckCircle2 className="w-5 h-5" /> Uploaded Successfully
            </div>
          ) : (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                onClick={handleUploadClick}
                disabled={uploadStatus === "uploading"}
                className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed text-[#0F172A] px-6 py-2.5 rounded-lg font-bold shadow-lg shadow-emerald-500/20 transition-all"
              >
                {uploadStatus === "uploading" ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                ) : (
                  <><CloudUpload className="w-5 h-5" /> Upload Receipt</>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {uploadStatus === "error" && (
        <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-lg text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {uploadMessage}
          <button
            onClick={() => setUploadStatus("idle")}
            className="ml-auto text-xs underline hover:text-rose-300"
          >
            Dismiss
          </button>
        </div>
      )}

      {uploadStatus === "success" && uploadMessage && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-3 rounded-lg text-sm">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          {uploadMessage}
        </div>
      )}

      <div className="flex flex-col xl:flex-row gap-6 flex-1 min-h-0">
        {/* Left Side: Grid */}
        {receipts.length > 0 ? (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 content-start">
            {receipts.map((receipt) => {
              const statusStyle = STATUS_STYLES[receipt.status] || "bg-slate-700 text-slate-300";
              return (
                <button
                  key={receipt.id}
                  onClick={() => setSelectedReceipt(receipt)}
                  className={`bg-[#1E293B] rounded-xl overflow-hidden border border-slate-700/50 hover:border-emerald-500/50 transition-colors cursor-pointer group text-left ${
                    selectedReceipt?.id === receipt.id ? "ring-2 ring-emerald-500" : ""
                  }`}
                >
                  {/* Image Area */}
                  <div className="relative h-48 bg-gradient-to-b from-slate-800 to-slate-900 w-full overflow-hidden flex items-center justify-center">
                    <div className="text-slate-600">
                      <FileUp className="w-12 h-12 opacity-30" />
                    </div>
                    <div className="absolute top-3 right-3 z-10">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded shadow-sm border ${statusStyle}`}>
                        {receipt.status.charAt(0).toUpperCase() + receipt.status.slice(1)}
                      </span>
                    </div>
                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1E293B] via-transparent to-transparent"></div>
                  </div>

                  {/* Info Area */}
                  <div className="p-4">
                    <h3 className="font-bold text-white truncate mb-2">{receipt.merchant}</h3>
                    <div className="flex items-end justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-500 leading-tight">
                          {new Date(receipt.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </div>
                      <span className="text-lg font-bold text-emerald-500">
                        ${receipt.amount?.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-4">
              <CloudUpload className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Receipts Yet</h3>
            <p className="text-slate-400 max-w-md">Upload your first receipt to start tracking and managing your expenses.</p>
          </div>
        )}

        {/* Right Side: Details Panel */}
        <div className="w-full xl:w-[400px] bg-[#1E293B] rounded-xl border border-slate-700/50 flex flex-col flex-shrink-0">
          <div className="p-5 border-b border-slate-700/50 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Receipt Details</h2>
            {selectedReceipt && (
              <button
                onClick={() => setSelectedReceipt(null)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="p-5 flex-1 overflow-y-auto flex flex-col">
            {selectedReceipt ? (
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Merchant</label>
                  <p className="text-lg font-bold text-white">{selectedReceipt.merchant}</p>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Date</label>
                  <p className="text-lg font-bold text-white">
                    {new Date(selectedReceipt.date).toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Amount</label>
                  <p className="text-2xl font-bold text-emerald-500">
                    ${selectedReceipt.amount?.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Status</label>
                  <span className={`inline-block mt-1 px-3 py-1 rounded text-xs font-bold border ${
                    STATUS_STYLES[selectedReceipt.status] || "bg-slate-700 text-slate-300"
                  }`}>
                    {selectedReceipt.status.charAt(0).toUpperCase() + selectedReceipt.status.slice(1)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-3">
                  <Sparkles className="w-6 h-6 text-slate-500" />
                </div>
                <h3 className="text-sm font-bold text-slate-300 mb-1">Select a Receipt</h3>
                <p className="text-xs text-slate-500 max-w-[200px]">Choose a receipt from the list to view its extracted details.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}