# Switching on AI document reading

The website works without this. Until it is done, the form says "AI reading is off" and is filled in by hand.

1. Create a Claude API key at https://platform.claude.com (this is a paid account, separate from claude.ai). Set a monthly spend limit there.
2. In Supabase, open SQL Editor, paste the whole of `ai-setup.sql` and click Run.
3. In Supabase, open Edge Functions and create a new function in the dashboard editor. Name it exactly `ai-intake`, replace the sample code with the whole of `ai-intake.ts`, and deploy.
4. In that function's details, switch off JWT verification. The demo has no real sign-in, and the function has its own website check and daily limit.
5. In Edge Functions, open Secrets and add `ANTHROPIC_API_KEY` with your key. Never put the key in the website, in GitHub or in a chat.
6. Reload the website. The form should say "AI reading is on".

Optional secret: `AI_DAILY_LIMIT`, the number of documents a day for the whole demo. The default is 40.

## What to know

- Each document is sent to Anthropic's Claude service (model `claude-opus-5-6`), which keeps data for 30 days. Use sample files only in this demo: no student, staff or patient data.
- The website check stops casual misuse, but it can be faked by a skilled person. The daily limit and your spend limit cap the cost.
- The AI only suggests. A person must tick a box confirming that every field was checked. It never submits, approves or scores.
