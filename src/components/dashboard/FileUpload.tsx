"use client";

import React, { useRef, useState, useCallback } from "react";
import { FileUp, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

type UploadStatus = "idle" | "uploading" | "success" | "error";

export default function FileUpload() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [message, setMessage] = useState("");
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setStatus("idle");
    setMessage("");
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const uploadCSV = useCallback(async (file: File) => {
    const text = await file.text();
    const rows = text.split("\n").filter((r) => r.trim());

    if (rows.length < 2) {
      setStatus("error");
      setMessage("CSV file appears to be empty or has no data rows.");
      return;
    }

    // Parse CSV header
    const headers = rows[0].split(",").map((h) => h.trim().toLowerCase());
    const requiredFields = ["date", "amount", "description"];
    const missing = requiredFields.filter(
      (f) => !headers.some((h) => h.includes(f))
    );

    if (missing.length > 0) {
      setStatus("error");
      setMessage(
        `Missing required columns: ${missing.join(", ")}. Expected: Date, Amount, Description.`
      );
      return;
    }

    // Parse transactions
    const transactions: Record<string, string>[] = [];
    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i].split(",");
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h] = (cols[idx] || "").trim();
      });
      transactions.push(obj);
    }

    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactions }),
    });

    const data = await res.json();

    if (!res.ok) {
      setStatus("error");
      setMessage(data.error || "Upload failed.");
      return;
    }

    setStatus("success");
    setMessage(
      `Imported ${data.inserted} transaction${data.inserted !== 1 ? "s" : ""}${
        data.duplicates > 0
          ? `. ${data.duplicates} duplicate${data.duplicates !== 1 ? "s" : ""} skipped.`
          : "."
      }`
    );

    // Reload page after 2 seconds to show new data
    setTimeout(() => window.location.reload(), 2000);
  }, []);

  const uploadImage = useCallback(async (file: File) => {
    // Convert image to base64
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    // Send to assistant API for receipt extraction
    const res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Extract receipt data from this image",
        imageBase64: base64,
        history: [],
      }),
    });

    if (!res.ok) {
      setStatus("error");
      setMessage("Failed to process receipt image. Please try again.");
      return;
    }

    setStatus("success");
    setMessage("Receipt uploaded and being processed. Check the Receipts page for results.");

    // Reload page after 2 seconds
    setTimeout(() => window.location.reload(), 2000);
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    const isCSV = file.name.endsWith(".csv");
    const isImage = /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(file.name);

    if (!isCSV && !isImage) {
      setStatus("error");
      setMessage("Unsupported file type. Please upload a CSV file or an image (JPG, PNG, WEBP).");
      setFileName(file.name);
      return;
    }

    setFileName(file.name);
    setStatus("uploading");
    setMessage("");

    try {
      if (isCSV) {
        await uploadCSV(file);
      } else {
        await uploadImage(file);
      }
    } catch (err) {
      console.error(err);
      setStatus("error");
      setMessage("Failed to process file. Please try again.");
    }
  }, [uploadCSV, uploadImage]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) uploadFile(file);
    },
    [uploadFile]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) uploadFile(file);
    },
    [uploadFile]
  );

  // Success state
  if (status === "success") {
    return (
      <div className="bg-slate-800/30 border border-emerald-500/50 rounded-xl p-8 flex flex-col items-center justify-center text-center">
        <div className="bg-emerald-500/20 p-3 rounded-lg text-emerald-500 mb-4">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-white mb-1">Upload Successful</h3>
        <p className="text-xs text-slate-400 mb-4">{message}</p>
        <button
          onClick={reset}
          className="text-xs text-emerald-500 hover:text-emerald-400 underline"
        >
          Upload another file
        </button>
      </div>
    );
  }

  // Error state
  if (status === "error") {
    return (
      <div className="bg-slate-800/30 border border-rose-500/50 rounded-xl p-8 flex flex-col items-center justify-center text-center">
        <div className="bg-rose-500/20 p-3 rounded-lg text-rose-500 mb-4">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-white mb-1">Upload Failed</h3>
        <p className="text-xs text-slate-400 mb-4">{message}</p>
        <button
          onClick={reset}
          className="text-xs text-emerald-500 hover:text-emerald-400 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  // Uploading state
  if (status === "uploading") {
    return (
      <div className="bg-slate-800/30 border border-slate-600 rounded-xl p-8 flex flex-col items-center justify-center text-center">
        <div className="bg-slate-700 p-3 rounded-lg text-emerald-500 mb-4">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <h3 className="font-bold text-white mb-1">Uploading {fileName}...</h3>
        <p className="text-xs text-slate-400">Processing your file</p>
      </div>
    );
  }

  // Idle state - the drop zone
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`bg-slate-800/30 border border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
        isDragOver
          ? "border-emerald-500 bg-emerald-500/10 scale-[1.02]"
          : "border-slate-600 hover:bg-slate-800/50 hover:border-slate-500"
      }`}
    >
      <div className="bg-slate-700 p-3 rounded-lg text-slate-300 mb-4">
        <FileUp className="w-6 h-6" />
      </div>
      <h3 className="font-bold text-white mb-1">Upload Transactions</h3>
      <p className="text-xs text-slate-400">Drag and drop CSV or image (receipt) here, or click to browse</p>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </div>
  );
}