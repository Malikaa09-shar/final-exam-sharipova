# GreenPulse — Habit & Streak Tracker

**Student:** Malika Sharipova  
**Project:** 5 — Habit and Streak Tracker  
**Theme:** Cyber Neon, dark green accent  
**Data topic:** Sport habits  
**Special rule:** Archive a habit (hide it, do not delete it)

## Links

- GitHub repository: https://github.com/Malikaa09-shar/final-exam-sharipova
- Live app: https://malikaa09-shar.github.io/final-exam-sharipova/ (published with GitHub Pages).
- Database: Supabase schema is ready in `supabase.sql`; the app currently uses local preview until a project URL and public anon key are configured in `app.js`.

## What it does

- Create a sport habit with a nickname and a weekly goal.
- Check in once per day; duplicate and future check-ins are blocked.
- See the last 14 days, weekly progress, current streak, longest streak, XP, and level.
- Archive a habit by hiding it while preserving the database row and check-in history. Restore it from the Archived tab.
- Show loading, empty, error, preview, and success states. The layout supports phone widths from 375 px.
- Use Supabase for shared online data, or local storage for a quick browser preview.

## Files and concept map

```text
index.html  → page structure, labels, forms, footer
style.css   → Cyber Neon colors, responsive layout, states
app.js      → events, rendering, local preview, Supabase calls
logic.js    → pure habit rules: goals, check-ins, streaks, XP, archive
tests.html  → browser page for the five self-tests
tests.js    → runs self-tests without a database
supabase.sql→ habits/checkins tables, constraints, and RLS policies
```

Data flow: **form → app.js → logic.js validation → Supabase or local preview → app.js rendering**. Supabase stores `habits` and `checkins`; `habit_id` connects each check-in to a habit. RLS is enabled. The policies let the anonymous demo read, insert, and update rows, so use nicknames only and no private information.

## Supabase setup

1. Create a Supabase project and open **SQL Editor**.
2. Run all of `supabase.sql` to create the two tables, constraints, and RLS policies.
3. Open **Project Settings → API**. Copy the Project URL and the public `anon` key.
4. In `app.js`, replace `YOUR_SUPABASE_PROJECT_URL` and `YOUR_SUPABASE_ANON_KEY` with those values.
5. Never paste a password or the `service_role` key into this project. The `anon` key is intended for a public web app; RLS policies control its database access.

If you skip setup, the app runs in local preview mode. Local preview saves data in this browser only and does not satisfy the shared-database requirement.

## Deploy with GitHub Pages

In GitHub, open **Settings → Pages**, choose branch `main` and folder `/ (root)`, then save. Wait for the Pages URL and open it in a private window. Test the public URL on a phone, then add both the repository URL and app URL above and submit them in Moodle.

## Self-tests

Open `tests.html` in a browser. It checks nickname validation, weekly goal bounds, duplicate check-ins, streak calculation, and XP/level calculation. All five tests should pass without connecting to Supabase.

**Local logic check:** 5 / 5 self-tests passed on 17 December 2026.

## AI log

1. Prompt: “Final Exam Part 2: Build and Deploy…” — used to extract the required files, database rules, schedule, and grading checklist.
2. Prompt: “давай сначала обсудим помом сделаем обьясни” — used to explain the exam before building.
3. Prompt: “Malika Sharipova — 5. Habit and Streak Tracker — Cyber Neon — Sport — archive a habit (hide, do not delete).” — used to select the card and visual direction.

**One AI mistake:** I first guessed that the older Group 4 assignment meant this exam used Project 4, Recursion Lab. The Moodle row showed Project 5, Habit and Streak Tracker; the project was corrected before submission.

## Exam commit plan

Make at least eight commits during the exam, committing after each working step. The Moodle card’s archive rule is implemented as a core feature. At minute 60, apply the teacher’s separate change request and start that commit message with `CHANGE:`. Both contributors should use their own GitHub account for their own work.
