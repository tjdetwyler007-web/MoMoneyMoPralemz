# Our Money Plan

A shared household money tracker for one or two people (and any corporations they own). It tracks your daily spending budget, debts, goals, statements and investments, and includes two AI coaches (money and investing).

- **Website:** GitHub Pages (free)
- **Database and sign-in:** Supabase (free tier)
- **AI:** Claude API with web search, called from a Supabase Edge Function so your key stays secret
- **Top investors' holdings:** SEC EDGAR 13F filings (free public data)

Setup takes about 30–45 minutes, once.

---

## 1. Supabase: create the database

1. In Supabase, click **New project**. Name it `our-money-plan`, choose region **Canada (Central)**, and save the database password somewhere safe.
2. Open **SQL Editor**, click **New query**, paste all of `supabase/schema.sql`, and click **Run**.
3. Open **Authentication → URL Configuration**:
   - **Site URL:** `https://YOUR-GITHUB-USERNAME.github.io/our-money-plan/`
   - **Redirect URLs:** add the same address.

   This is the address from step 5.

## 2. Anthropic: create an API key for this app

Give this app its own workspace so it has its own spending cap, separate from your other project.

1. Sign in at **platform.claude.com** (the Claude Console).
2. Go to **Settings → Workspaces → Create workspace** and name it `Our Money Plan`.
3. Click the new workspace, open **Spend limits**, and set a monthly cap (e.g. $20). Turn on an alert.
4. Go to **Settings → API keys**, select the **Our Money Plan** workspace, and click **Create key**. Name it `our-money-plan-supabase`.
5. **Copy the key now.** It's shown only once. Don't paste it into GitHub, this app's files, or a chat.
6. Make sure **web search is enabled** for your organization in the Console settings. It's an admin setting, and the investment coach needs it.
7. Make sure the organization has API credits under **Billing**.

## 3. Supabase: add the two server functions and their secrets

1. In Supabase, open **Edge Functions → Secrets** and add:

   | Name | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | the key from step 2 |
   | `SEC_USER_AGENT` | `OurMoneyPlan your-email@example.com` (the SEC requires a contact email) |

   Optional: `MODEL` (default `claude-sonnet-5-5`) and `MODEL_QUICK` (default `claude-haiku-5-5`).

2. Open **Edge Functions → Deploy a new function → Via Editor**:
   - Name it **`coach`**, paste `supabase/functions/coach/index.ts`, and click **Deploy**.
   - Repeat with the name **`investors`** and `supabase/functions/investors/index.ts`.
   - Repeat with the name **`prices`** and `supabase/functions/prices/index.ts`. This one gives free, delayed prices for your holdings.

   Keep **Verify JWT** turned on for all three. Only signed-in household members can use them.

   *Using the command line instead:* `supabase functions deploy coach`, `supabase functions deploy investors` and `supabase functions deploy prices`.

## 4. Connect the website to Supabase

1. In Supabase, open **Project Settings → API**. On newer projects this is **API Keys**.
2. Copy the **Project URL** and the **anon** key. Newer projects call it the **publishable** key.
3. Paste both into `config.js`.

These two values are designed to be public. Your data is protected by sign-in and row-level security. **Never** put the Anthropic key in `config.js`.

## 5. GitHub: publish the site

1. Create a new repository called `our-money-plan`. It needs to be **public** for free GitHub Pages. That's fine: no financial data lives in the repo.
2. Upload these files: `index.html`, `app.js`, `shim.js`, `config.js`, `README.md`, `.gitignore` and the `supabase/` folder. Use **Add file → Upload files**, or `git push`.
3. Go to **Settings → Pages**, set **Source: Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. After a minute or two the site is live at `https://YOUR-GITHUB-USERNAME.github.io/our-money-plan/`.

## 6. First sign-in and moving your data over

1. **First person:** open the site, tap **Create account**, then **Create our household** and type your names.
2. Choose **Create our household** and select **`data-backup.json`** to bring over your debts, goals, checklist and budget.
   - **Don't upload `data-backup.json` to GitHub.** `.gitignore` already excludes it. Keep it private.
3. Open **Budget setup**, copy the **invite code**, and send it to your partner.
4. **Partner:** open the site, create an account, choose **Joining your partner?** and enter the code.
5. Once you've both joined, go to Supabase → **Authentication → Sign In / Providers** and turn **off** "Allow new users to sign up". No one else can then create an account and use your AI credits.

---

## Costs

- **GitHub Pages and the Supabase free tier:** $0. Supabase pauses free projects after about a week with no activity. Open the app weekly, or click Restore in Supabase if it pauses.
- **Claude API:** billed by usage. Each web search costs extra (about $10 per 1,000 searches, plus tokens). Check the current prices on the Claude pricing page. Your workspace spend limit from step 2 caps the total.
- **SEC data and prices:** free. 13F results are cached for 12 hours. Prices come from Yahoo Finance's public data, which is delayed and unofficial. If a price can't be found, the app falls back to the AI coach's web search.

## Following different investors

Edit `DEFAULT_INVESTORS` in `supabase/functions/investors/index.ts` (each needs a name and an SEC CIK number), then redeploy the function. Look up CIK numbers with EDGAR's company search on sec.gov.

## Important

- The investment coach is for **education and research, not licensed financial advice**. It names real funds and explains the trade-offs. Confirm big decisions with a fee-only advisor, and confirm tax moves with your CPA.
- 13F filings are due up to 45 days after each quarter ends and show long positions only. Treat them as ideas to research, not buy signals.
