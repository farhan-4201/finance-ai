# FinanceAI — AI-Powered Personal Finance Management

[![Next.js](https://img.shields.io/badge/Next.js-16.2.7-black)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-2.x-3ECF8E)](https://supabase.com)
[![Groq](https://img.shields.io/badge/Groq-Llama_3.3_70B-F97316)](https://groq.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

<p align="center">
  <img src="public/FinanceAI_logo.png" alt="FinanceAI Logo" width="120" height="120" />
</p>

**FinanceAI** is a modern, AI-powered personal finance management application that helps users track spending, manage budgets, analyze transactions through natural language chat, and scan receipts — all with an intelligent assistant powered by Groq's LLaMA models.

---

## 🚀 Features

### ✅ Fully Implemented

| Feature | Description |
|---|---|
| **🔐 Authentication** | Full signup/login flow via Supabase Auth with Row Level Security |
| **📊 Dashboard** | Financial overview with monthly spend, income, spending by category, budget tracker, and recent transactions |
| **📁 CSV Upload** | Drag-and-drop CSV import with automatic deduplication via SHA256 hashing |
| **💬 AI Chat** | Natural language queries about finances with streaming SSE responses |
| **🎯 Intent Classification** | Zero-cost regex-based router categorizes queries before any LLM call |
| **🏷️ Budget Tracking** | Create/edit/delete category budgets with visual progress bars |
| **🧾 Receipt Scanning** | Upload receipt images → base64 → Groq vision model extracts structured data |
| **🔥 Smart SQL Aggregation** | Never sends raw rows to LLM — server-side SQL aggregations produce compact summaries |
| **🛡️ Row-Level Security** | Every table enforces per-user data isolation via Supabase RLS |

### 🧪 Stubbed / Not Fully Surfaced

- **Recurring Transaction Detection**: SQL written in schema, not surfaced in UI
- **Anomaly Detection**: Described in code comments, logic pending

### ❌ Skipped (Scope Constraints)

- **Plaid API Integration**: Compliance overhead for a demo project
- **Push Notifications**: Requires background workers

---

## 🏗️ Architecture

### Pipeline: SQL → Summary → LLM

```
User Query
    │
    ▼
[Intent Classifier] ──→ Regex-based routing (zero LLM cost)
    │
    ├── "simple_lookup" ──→ SQL aggregation on Supabase
    ├── "budget_check"   ──→ SQL aggregation + budgets query
    ├── "time_comparison"──→ Two SQL aggregations (this month + last month)
    ├── "receipt_extract"──→ Base64 image → Groq Vision model
    └── "general_advice"  ──→ SQL aggregation + budgets + user context
                            │
                            ▼
                   Compact JSON Context
                   (never raw rows)
                            │
                            ▼
                   Groq LLaMA 3.3 70B
                   (streaming SSE response)
```

### Key Design Decisions

#### Large Context Handling
- **Never send raw transaction rows to the LLM.** This would hit context limits and slow generation.
- `buildTransactionSummary()` runs SQL aggregations server-side and returns a compact JSON object:
  ```json
  {
    "period": { "start": "2026-06-01", "end": "2026-06-30" },
    "total_spent": 2450.75,
    "total_income": 5000.00,
    "by_category": { "Groceries": 450.00, "Rent": 1200.00, ... },
    "top_merchants": [
      { "name": "Walmart", "amount": 320.50 },
      { "name": "Netflix", "amount": 15.99 }
    ],
    "transaction_count": 42
  }
  ```
- Only the **last 6 conversation turns** are kept in context to avoid token overflow.

#### LLM Routing Strategy
1. **Intent Classifier** (zero cost, pure regex) — runs locally before any API call
2. **Groq llama-3.3-70b-versatile** — used for all assistant turns (text analysis)
3. **Groq llama-3.2-11b-vision-preview** — used for receipt image extraction
4. **Streaming SSE** — responses stream chunk-by-chunk from backend to frontend

#### CSV Deduplication
- Each transaction generates a SHA256 hash of `(user_id + date + amount + description)`
- The `hash` column has a `UNIQUE` constraint in the database
- Duplicates are silently skipped with a count reported to the user

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16.2.7 (App Router, React 19) |
| **Language** | TypeScript 5 |
| **Styling** | Tailwind CSS 4 |
| **UI Components** | shadcn/ui, Lucide Icons |
| **Database** | Supabase (PostgreSQL) |
| **Authentication** | Supabase Auth + SSR cookies |
| **AI / LLM** | Groq API (llama-3.3-70b-versatile, llama-3.2-11b-vision-preview) |
| **CSV Parsing** | PapaParse |
| **Date Handling** | date-fns |
| **Fonts** | Geist (Vercel) |

---

## 📁 Project Structure

```
finance-ai/
├── public/
│   ├── FinanceAI_logo.png      # App logo
│   └── images/                  # Static images
├── src/
│   ├── app/
│   │   ├── (auth)/              # Auth route group
│   │   │   ├── layout.tsx
│   │   │   ├── login/page.tsx   # Login page
│   │   │   └── signup/page.tsx  # Signup page
│   │   ├── (dashboard)/         # Dashboard route group
│   │   │   ├── layout.tsx       # Dashboard layout (sidebar + topbar)
│   │   │   ├── page.tsx         # Main dashboard
│   │   │   ├── budgets/page.tsx # Budget management
│   │   │   ├── chat/page.tsx    # AI chat interface
│   │   │   ├── receipts/page.tsx# Receipt management
│   │   │   ├── settings/page.tsx# User settings
│   │   │   └── transactions/page.tsx # Transaction list
│   │   ├── api/
│   │   │   ├── assistant/route.ts  # AI chat + streaming endpoint
│   │   │   ├── budgets/route.ts    # Budgets CRUD
│   │   │   ├── receipts/route.ts   # Receipts endpoint
│   │   │   └── transactions/route.ts # CSV upload endpoint
│   │   ├── auth/callback/      # Auth callback route
│   │   ├── globals.css
│   │   ├── layout.tsx           # Root layout
│   │   └── favicon.ico
│   ├── components/
│   │   ├── budgets/             # BudgetCard, BudgetForm
│   │   ├── chat/                # ChatInput, ChatMessage, ChatPanel
│   │   ├── dashboard/           # FileUpload (CSV & image drag-drop)
│   │   ├── layout/              # Sidebar, TopBar
│   │   ├── transactions/        # TransactionTable, UploadCSV
│   │   └── ui/                  # shadcn/ui components (button)
│   ├── lib/
│   │   ├── groq.ts              # OpenAI client + Groq model config
│   │   ├── intent-classifier.ts  # Zero-cost regex intent router
│   │   ├── transaction-summary.ts# SQL aggregation → compact JSON
│   │   ├── utils.ts             # Utility functions
│   │   └── supabase/
│   │       ├── client.ts        # Browser Supabase client
│   │       └── server.ts        # Server Supabase client
│   └── middleware.ts            # Auth middleware (route protection)
├── supabase/
│   └── schema.sql              # Database schema + RLS policies
├── .gitignore
├── components.json             # shadcn/ui config
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── README.md
```

---

## 🔧 Setup & Installation

### Prerequisites

- Node.js 20+
- npm, pnpm, or yarn
- A Supabase account (free tier)
- A Groq API key (free tier)

### 1. Clone the Repository

```bash
git clone https://github.com/farhan-4201/finance-ai.git
cd finance-ai
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GROQ_API_KEY=your_groq_api_key
```

- **Supabase URL & Anon Key**: Find these in your Supabase project dashboard → Settings → API
- **Groq API Key**: Get one at [console.groq.com](https://console.groq.com/keys)

### 4. Database Setup

1. Go to your Supabase project dashboard → **SQL Editor**
2. Click **New Query**
3. Copy the entire contents of `supabase/schema.sql` and paste it
4. Click **Run**

This creates the following tables with RLS:
- `transactions` — Financial transactions with dedup hash
- `budgets` — Monthly category budgets
- `user_context` — User preferences and remembered facts
- `chat_messages` — Conversation history

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📘 How to Use

### Sign Up / Sign In
1. Navigate to `/signup` to create a new account
2. Check your email for the confirmation link
3. Sign in at `/login`

### Dashboard
- View your **monthly spend**, **income**, and **transaction count**
- See **spending by category** with visual bars
- Track **budgets** against monthly limits
- View **recent transactions**
- Use the **chat panel** to ask questions

### Upload Transactions (CSV)
1. Drag and drop a CSV file onto the upload zone on the Dashboard
2. Required columns: `date`, `amount`, `description` (case-insensitive)
3. Optional columns: `merchant`, `category`, `type`
4. Duplicate transactions are automatically detected and skipped

### AI Chat
- Ask questions like:
  - "How much did I spend this month?"
  - "What's my biggest expense?"
  - "Am I on track with my grocery budget?"
  - "How does this month compare to last month?"
- Attach receipt images for AI-powered extraction
- Get streaming responses in real-time

### Budgets
- Create monthly budgets by category
- Visual progress bars show spending status
- Color-coded alerts: green (on track), orange (caution), red (over budget)
- Edit or delete budgets as needed

### Receipts
- Upload receipt images for automatic data extraction
- View extracted receipt details including merchant, date, and amount
- Receipts are stored as transactions in the database

### Settings
- Update profile information (name, email)
- Change password
- Manage notification preferences (coming soon)
- AI preferences (coming soon)
- Billing & plan management (coming soon)

---

## 🧠 Design Trade-offs & Rationale

| Decision | Rationale |
|---|---|
| **SQL aggregation over vector DB** | Simpler, sufficient for current scope. No pgvector dependency. |
| **Regex intent classifier** | Zero cost, instant routing. LLM not needed for "what's my total spend?" |
| **Groq free tier** | Fast inference, but occasional rate limits under heavy load. |
| **Supabase free tier** | 500MB storage limit — sufficient for personal finance data. |
| **No Plaid integration** | Compliance overhead outweighs benefit for this demo. Manual CSV upload as alternative. |
| **Base64 image for receipts** | Simplest approach — no file storage needed. Images sent directly to vision model. |
| **SSE over WebSockets** | Simpler to implement, sufficient for unidirectional streaming. |

## 🔮 Future Improvements

- [ ] **pgvector** for semantic transaction search (e.g., "find that Uber trip last month")
- [ ] **Plaid sandbox integration** for automated bank sync
- [ ] **Recurring transaction detection** surfaced in UI
- [ ] **Background job** for daily budget alerts via email
- [ ] **Anomaly detection** (unusual spending patterns)
- [ ] **Multi-currency support** with real-time exchange rates
- [ ] **Budget rollover** — unspent amounts carry to next month
- [ ] **Receipt image storage** in Supabase Storage
- [ ] **Mobile-responsive PWA**

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org) — React framework
- [Supabase](https://supabase.com) — Backend as a Service
- [Groq](https://groq.com) — Fast AI inference
- [shadcn/ui](https://ui.shadcn.com) — UI components
- [Lucide](https://lucide.dev) — Icons
- [Tailwind CSS](https://tailwindcss.com) — Styling