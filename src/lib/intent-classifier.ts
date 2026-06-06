// Zero LLM cost — pure regex/keyword matching
// This runs BEFORE any API call to route cheaply

export type Intent =
  | "simple_lookup"
  | "budget_check"
  | "time_comparison"
  | "receipt_extract"
  | "general_advice"
  | "out_of_scope";

export function classifyIntent(message: string, hasImage: boolean): Intent {
  if (hasImage) return "receipt_extract";

  const m = message.toLowerCase();

  if (/budget|limit|over budget|on track|allowance/.test(m)) return "budget_check";

  if (
    /last month|this month|vs |compared|same time|year over year|previous/.test(m)
  )
    return "time_comparison";

  if (
    /how much|total|spent|spend|cost|paid|charged|transactions/.test(m)
  )
    return "simple_lookup";

  if (
    /advice|suggest|save|cut|reduce|tip|recommend|should i/.test(m)
  )
    return "general_advice";

  if (
    /weather|politics|recipe|game|sport|joke|news/.test(m)
  )
    return "out_of_scope";

  return "simple_lookup"; // safe default
}
