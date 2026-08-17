# CurricuLens — Guided Testing Script

A step-by-step script with real sample data you can follow (or hand to a friend) to exercise every feature — Builder, Graph, Linter (including cycle detection), Health, Industry Alignment, AI Recommendations, and What-If Simulation.

Do this on a **fresh curriculum** so the results are predictable and don't collide with the seeded sample data.

---

## Step 0 — Create a test curriculum

On `/`, use the "Create a curriculum" form:

| Field | Value |
|---|---|
| Name | `Test University — CSE` |
| Program Type | `B.Tech CSE` |
| Duration (years) | `4` |
| Description | `Sandbox curriculum for testing CurricuLens` |

Click it to open the dashboard, then go to **Builder**.

---

## Step 1 — Add semesters

Add three semesters, in order:

1. `Semester 1`
2. `Semester 2`
3. `Semester 3`

---

## Step 2 — Add a fully-detailed course: DBMS

In **Semester 2**, click **Add Course**:

| Field | Value |
|---|---|
| Code | `CS301` |
| Title | `Database Management Systems` |
| Credits | `4` |
| Description | `Relational database design, SQL, normalization, transactions.` |

Click into the course card to open its **Course Details Panel**, then fill in each tab:

**Skills tab** — add:
- `Database Design`
- `SQL`

**Learning Outcomes tab** — add:
- `Design a normalized relational schema`
- `Write complex SQL queries involving joins and aggregation`

**Assessments tab** — add:
- Title `DBMS Midterm Exam`, Type `Exam`, Weight `30`
- Title `Database Design Project`, Type `Project`, Weight `40`

**Modules tab** — add:
- Module: `Relational Model` → Topic: `Normalization`
- Module: `Transactions` → Topic: `ACID Properties`

At this point, DBMS should show **zero** linter findings on its own — it has skills, learning outcomes, assessments, and modules.

---

## Step 3 — Add a prerequisite course: Data Structures

In **Semester 1**, add:

| Field | Value |
|---|---|
| Code | `CS201` |
| Title | `Data Structures` |
| Credits | `4` |

Add skill: `Data Structures`.

Now go back into **DBMS (CS301)** → **Prerequisites tab** → **Add Prerequisite** → select `CS201 — Data Structures`, type `hard`.

This is a **valid** prerequisite (Semester 1 before Semester 2) — refresh the Linter and confirm no `INVALID_PREREQUISITE_ORDER` finding appears for it.

---

## Step 4 — Trigger CRITICAL findings: prerequisite cycle

In **Semester 3**, add two more courses:

| Code | Title | Credits |
|---|---|---|
| `CS401` | `Advanced Database Systems` | `3` |
| `CS402` | `Distributed Query Processing` | `3` |

Now create a cycle:

1. Open **CS401** → Prerequisites → Add Prerequisite → requires `CS402`, type `hard`.
2. Open **CS402** → Prerequisites → Add Prerequisite → requires `CS401`, type `hard`.

Go to **Linter** (`/curricula/:id/linter`) and refresh. You should now see:

- **1 CRITICAL — `PREREQUISITE_CYCLE`**, with evidence like `CS401 → CS402 → CS401`.

Click **"View in Graph"** on that finding — it should jump to the Graph page with both courses highlighted and framed in view.

**Bonus test — invalid ordering:** open **CS401** (Semester 3) → add a prerequisite requiring `CS301` DBMS (also Semester... wait, DBMS is Semester 2, so this one is *valid*). To trigger `INVALID_PREREQUISITE_ORDER` instead, do the reverse: open **CS201** (Semester 1) and try adding a prerequisite requiring **CS401** (Semester 3) — a course can't require something taught later. Confirm a second CRITICAL finding appears. Remove it afterward so it doesn't interfere with later steps.

---

## Step 5 — Trigger WARNING findings

Now let's deliberately create the warning-level rules, one at a time, refreshing the Linter after each:

1. **`COURSE_WITH_NO_SKILLS`** — leave `CS402` with no skills mapped (already true from Step 4). Confirm the warning appears.
2. **`UNASSESSED_LEARNING_OUTCOME`** — on DBMS, add a third learning outcome: `Explain the CAP theorem` — but don't link any assessment to it. Confirm the warning appears.
3. **`UNMAPPED_ASSESSMENT`** — on DBMS, add a new assessment `Pop Quiz`, Type `Quiz`, Weight `5` — but don't link it to any learning outcome. Confirm the warning appears.
4. **`EMPTY_COURSE`** — add one more course, `CS403 — Elective Seminar`, 2 credits, and leave it completely empty (no modules/skills/outcomes/assessments). Confirm the warning appears.
5. **`ORPHAN_SKILL`** — go to any course's Skills tab and create a brand-new skill named `Quantum Computing` — attach it to nothing else. Actually, since attaching *is* how you create it, instead: attach it to `CS403`, then remove it from `CS403` via the ✕ on the badge. Confirm `ORPHAN_SKILL` now appears for `Quantum Computing`.

---

## Step 6 — Trigger SUGGESTION findings

1. **`POSSIBLE_TOPIC_OVERLAP`** — on `CS401`, add a module `Query Optimization` with topic `Normalization` (same exact topic name already used in DBMS's `Relational Model` module). Confirm a SUGGESTION appears listing both.
2. **`SEMESTER_WORKLOAD_IMBALANCE`** — go back to `CS402` and `CS403` and bump their credits up (e.g. set `CS402` to `10` credits via Modify in the Builder). This pushes Semester 3's total well above the curriculum average (>30% and ≥3 credits over). Confirm the SUGGESTION appears once the deviation is large enough.

By now your Linter page should show a healthy mix: **2+ CRITICAL, 5 WARNING, 2 SUGGESTION** (exact counts depend on which optional steps you did) — a good realistic test of the filters. Try the Severity and Category filter dropdowns to confirm they narrow the list correctly.

---

## Step 7 — Health Score

Go to `/curricula/:id/health`. With the findings from Steps 4–6 still in place, you should see:

- Overall score well below 100 (each CRITICAL is −15, each WARNING −4, each SUGGESTION −1)
- The **Prerequisite** category noticeably lower (from the cycle + ordering findings)
- The **Skill** category lower (from `COURSE_WITH_NO_SKILLS` / `ORPHAN_SKILL`)
- The **Structure** category lower (from `EMPTY_COURSE` / topic overlap)

Now go back to the Builder and **fix the cycle** (remove one of the CS401↔CS402 prerequisites) — return to Health and refresh. The Prerequisite category score and overall score should both jump up immediately (no caching).

---

## Step 8 — Industry Alignment

Go to `/curricula/:id/industry`, select **Backend Engineer**. With only `Database Design`, `SQL`, and `Data Structures` mapped so far, you should see:

- `Database Design` and `SQL` → **Covered**
- `Data Structures` → **Covered**
- `REST API Design`, `Node.js`, `System Design`, `Distributed Systems`, etc. → **Missing**

Now go add a skill `REST API Design` to any course (e.g. `CS403`) and a skill `System Design` to another — refresh the Industry page and watch the score increase and those two skills move from Missing to Covered.

Try switching the role dropdown to **Data Engineer** — since `SQL` is a required skill there too, watch the coverage table change entirely for the new role's requirement list.

---

## Step 9 — AI Recommendations

Go to `/curricula/:id/recommendations`, keep **Backend Engineer** selected. You should get up to 5 recommendations, each grounded in the actual findings above — e.g. something referencing the prerequisite cycle if you haven't fixed it yet, or the missing `Distributed Systems`/`System Design` industry skills. Click **"View Linter Findings"** / **"View Health Score"** / **"View Industry Analysis"** on a card to confirm each link lands on the right page with matching data.

If you fully fixed everything in Steps 4–8, revisit this page — it should switch to *"Your curriculum is currently healthy and well aligned. No major AI recommendations are necessary."* with no Groq call made (check server logs — no `[Groq Request]` line should print).

---

## Step 10 — What-If Simulation

Go to `/curricula/:id/simulate`. Without touching the real curriculum, propose:

1. **Add Course** — Semester: `Semester 3`, Code: `CS404`, Title: `Distributed Systems`, Credits: `4`.
2. **Add Skill** — Course: `CS404`, Skill: create/select `Distributed Systems`.
3. **Add Prerequisite** — Course: `CS404`, Requires: `CS301` (DBMS).

Select **Backend Engineer** as the role, click **Run Simulation**. You should see:

- Health score: **Before → After**, with an increase (the new course has a skill mapped, unlike the empty-course pattern)
- Industry score: **Before → After**, with an increase (Distributed Systems is a `core` Backend Engineer requirement — should move from Missing to Covered)
- "What Changed?" listing `+ CS404 — Distributed Systems added`, `+ Distributed Systems skill added to CS404`, `+ Prerequisite CS404 → CS301 added`

Go check the Builder — `CS404` should **not** exist yet. Only after clicking **Apply Changes** does it get created for real; **Discard** instead and confirm it still doesn't exist.

---

## Step 11 — Graph sanity check

Go to `/curricula/:id/graph`. Default view shows Courses + Skills. Turn on the **Modules**, **Topics**, **Learning Outcomes**, and **Assessments** filters one at a time and confirm each reveals the corresponding nodes you built above (e.g. `Relational Model` module, `Normalization` topic, `DBMS Midterm Exam` assessment). Search for `DBMS` in the search box and confirm the Database Management Systems course node highlights along with its connected skills/prerequisite/modules.

---

## Cleanup

Once you're done testing, you can just leave the test curriculum in place (it doesn't affect the seeded sample data), or delete individual pieces via the Builder's delete buttons — every delete asks for confirmation first.