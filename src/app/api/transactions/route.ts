import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { transactions } = body;
    if (!Array.isArray(transactions)) {
      return NextResponse.json({ error: "Expected an array of transactions" }, { status: 400 });
    }

    let inserted = 0;
    let duplicates = 0;

    for (const tx of transactions) {
      // 1. Normalize date
      let parsedDate = new Date(tx.date || tx.Date);
      if (isNaN(parsedDate.getTime())) {
        // Fallback to now if invalid date for some reason
        parsedDate = new Date();
      }
      const isoDate = parsedDate.toISOString().split("T")[0];

      // 2. Detect debit vs credit
      const rawAmount = parseFloat(tx.amount || tx.Amount || "0");
      const typeStr = (tx.type || tx.Type || "").toLowerCase();
      let isDebit = true;
      if (rawAmount > 0 && (typeStr === "credit" || typeStr === "income")) {
        isDebit = false;
      } else if (rawAmount < 0) {
        isDebit = true;
      }

      const absAmount = Math.abs(rawAmount);
      const desc = tx.description || tx.Description || "Unknown";

      // 3. Generate hash
      const hashInput = `${user.id}-${isoDate}-${absAmount}-${desc}`;
      const hash = crypto.createHash("sha256").update(hashInput).digest("hex");

      // 4. Insert
      const { error } = await supabase.from("transactions").insert({
        user_id: user.id,
        date: isoDate,
        amount: absAmount,
        description: desc,
        is_debit: isDebit,
        hash: hash,
        source: "csv",
      });

      if (error) {
        if (error.code === "23505") { // unique constraint violation
          duplicates++;
        } else {
          console.error("Insert error:", error);
        }
      } else {
        inserted++;
      }
    }

    return NextResponse.json({ inserted, duplicates });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
