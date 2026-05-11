# Motor Underwriting Leakage Detection — Live Presentation Demo

A dark-mode presentation tool to demonstrate the AI-driven leakage detection framework live in front of an audience. 10 pre-built cases, animated results, live session dashboard.

---

## How to put it on GitHub (5 steps)

**Step 1** — Go to [github.com](https://github.com), sign in, click **+** → **New repository**. Name it `leakage-demo`. Set to **Public**. Click **Create repository**.

**Step 2** — On the repo page, click **uploading an existing file**. Drag and drop all 5 files:
- `index.html`
- `style.css`
- `data.js`
- `engine.js`
- `demo.js`

Click **Commit changes**.

**Step 3** — Click **Settings** → **Pages** (left sidebar) → Source: **main** → **Save**.

**Step 4** — Wait 1–2 minutes. Your URL will be:
```
https://YOUR-USERNAME.github.io/leakage-demo/
```

**Step 5** — Open on a laptop, connect to a projector or screen share. Done.

---

## How to present it

**Layout:** Three panels — case list on the left, live result in the centre, session dashboard on the right.

**Individual cases:** Click any case on the left. There's a 600ms processing animation, then the full result appears — decision, triggers, Vahan data, computed IDV, all checks, flags.

**Run all:** Click "Run All Cases" to step through all 10 cases automatically with a short pause between each. Good for showing the range of outcomes.

**Dashboard (right panel):** Updates live as you run cases — total run, approved/review/hold counts, detection rate bar, flag type breakdown, run log.

---

## The 10 demo cases

| # | Scenario | Expected Decision |
|---|----------|------------------|
| 01 | Clean policy | Auto-Approve |
| 02 | Second-hand vehicle (1 transfer) | Manual Review — Trigger 1 |
| 03 | Low IDV below ₹1L threshold | Auto-Approve (no checks) |
| 04 | IDV inflated (+59% over IRDAI value) | Manual Review |
| 05 | Commercial vehicle declared as private car | Manual Review |
| 06 | NCB fraud — claimed 35%, claim on IIB 2023 | Manual Review |
| 07 | Multiple flags — wrong YOM, IDV inflated, NCB fraud, high-risk agent | HOLD |
| 08 | Vehicle over 5 years — IDV mutual agreement zone | Manual Review |
| 09 | High-risk agent (22% error rate) | Manual Review |
| 10 | Three ownership transfers | Manual Review — Trigger 1 |

---

*ICICI Lombard Motor Underwriting Internship Project · 2025*
