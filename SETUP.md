# Setup Instructions

To make the application fully functional, follow these setup steps:

## 1. Environment Variables
Create a file named `.env.local` in the root of the project (`E:\Finance AI\finance-ai\.env.local`) and add the following keys. 

You can find your Supabase URL and Anon Key in your Supabase project settings -> API.
You can get a Groq API key from [console.groq.com](https://console.groq.com/keys).

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GROQ_API_KEY=your_groq_api_key
```

## 2. Supabase Database Schema
You need to set up the database tables and Row Level Security (RLS) policies.

1. Go to your Supabase project dashboard.
2. Navigate to the **SQL Editor** on the left sidebar.
3. Click **New Query**.
4. Copy the entire contents of `supabase/schema.sql` (located in your project folder) and paste it into the editor.
5. Click **Run**.

*(Note: The schema handles `transactions`, `budgets`, `user_context`, `chat_messages` tables, and all necessary RLS policies so users only see their own data).*

## 3. Restart Development Server
After adding the `.env.local` file, you need to restart the Next.js development server to pick up the new environment variables.

1. Go to the terminal running `npm run dev`.
2. Stop it (`Ctrl+C`).
3. Run `npm run dev` again.
