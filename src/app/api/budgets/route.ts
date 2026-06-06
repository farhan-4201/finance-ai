import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Budgets GET endpoint" });
}

export async function POST() {
  return NextResponse.json({ message: "Budgets POST endpoint" });
}
