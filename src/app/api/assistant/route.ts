import { NextRequest, NextResponse } from "next/server";
import { groq, GROQ_MODEL, SYSTEM_PROMPT } from "@/lib/groq";
import { classifyIntent } from "@/lib/intent-classifier";
import { buildTransactionSummary } from "@/lib/transaction-summary";
import { createClient } from "@/lib/supabase/server";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

// Vision-capable Groq model for receipt/image processing
// See https://console.groq.com/docs/vision for current vision models
const VISION_MODEL = "llama-3.2-11b-vision-preview";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { message, imageBase64, history = [] } = body;

    const hasImage = !!imageBase64;

    // 1. Classify intent — zero LLM cost
    const intent = classifyIntent(message, hasImage);

    // 2. Build compact context — SQL aggregation, NOT raw rows
    const [summary, lastMonthSummary, budgetsResult, userCtxResult] = await Promise.all([
      buildTransactionSummary(user.id, 0),
      intent === "time_comparison" ? buildTransactionSummary(user.id, -1) : Promise.resolve(null),
      supabase.from("budgets").select("*").eq("user_id", user.id),
      supabase.from("user_context").select("memory").eq("user_id", user.id).single(),
    ]);

    const context = {
      query_intent: intent,
      transactions_summary: summary,
      last_month_summary: lastMonthSummary,
      budgets: budgetsResult.data || [],
      user_context: userCtxResult.data?.memory || {},
    };

    // 3. Normalize history: ensure all history entries have string content
    const normalizedHistory: ChatCompletionMessageParam[] = (history as { role: string; content: unknown }[])
      .slice(-6)
      .map((msg) => ({
        role: msg.role as "user" | "assistant",
        content: typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content),
      }));

    // 4. Build the current user message
    const userMessage: ChatCompletionMessageParam = hasImage
      ? ({
          role: "user",
          content: [
            { type: "text", text: `Context: ${JSON.stringify(context)}\n\n${message}` },
            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
          ],
        } as ChatCompletionMessageParam)
      : {
          role: "user",
          content: `Context: ${JSON.stringify(context)}\n\n${message}`,
        };

    const messages: ChatCompletionMessageParam[] = [
      ...normalizedHistory,
      userMessage,
    ];

    // 5. Use vision model for images, text model otherwise
    const model = hasImage ? VISION_MODEL : GROQ_MODEL;

    // 6. Stream the response
    const stream = await groq.chat.completions.create({
      model,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      temperature: 0.3,
      max_tokens: 512,
      stream: true,
    });

    // 7. Return SSE stream
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || "";
            if (text) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Assistant error" }, { status: 500 });
  }
}