# CurricuLens — AI-Powered Curriculum Intelligence Platform

CurricuLens helps institutions design, analyze, and continuously improve academic curricula by comparing them against deterministic quality rules, industry role requirements, and AI-generated recommendations — with a safe "what-if" simulator to preview changes before committing them.

This README covers:
1. What the project does
2. How to install and run it
3. A step-by-step walkthrough for trying it out
4. Exactly how each score/metric in the app is calculated

---

## 1. What's in the app

| Feature | What it does |
|---|---|
| **Curriculum Builder** | Build out Semesters → Courses → Modules → Topics, plus Skills, Learning Outcomes, Assessments, and Prerequisites. |
| **Knowledge Graph** | Interactive visual graph of how courses, skills, modules, and outcomes relate to each other. |
| **Linter** | Deterministic rule-based checker for structural problems (cycles, missing coverage, orphaned data, workload imbalance). |
| **Health Score** | A 0–100 score derived directly from Linter findings — "how structurally sound is this curriculum?" |
| **Industry Alignment** | Compares curriculum skills against seeded requirements for 6 industry roles (Backend Engineer, Frontend Engineer, Full Stack Engineer, Data Engineer, ML Engineer, Cloud/DevOps Engineer). |
| **AI Recommendations** | Uses Groq (Llama) to turn the Linter/Health/Industry findings into prioritized, evidence-linked improvement suggestions. |
| **What-If Simulation** | Preview the effect of proposed changes (add/remove a course, change a prerequisite, etc.) on Health and Industry scores *before* touching the real curriculum. |
| **Dashboard** | One-page overview of all of the above for a given curriculum. |

Every score in this app except the AI recommendation *text* is fully deterministic — the same curriculum data always produces the same numbers.

---

## 2. Prerequisites

- **Node.js 18+** (needed for the built-in `fetch` used to call Groq)
- **MongoDB** running locally, or a connection string to a hosted instance
- A **free Groq API key** — get one at [console.groq.com](https://console.groq.com)

---

## 3. Setup

```bash
git clone <this-repo>
cd curriculum-intelligence
```

### Backend

```bash
cd server
npm install
```

Create `server/.env`:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/curriculum_intelligence
CLIENT_ORIGIN=http://localhost:3000
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=llama-3.1-8b-instant
```

Seed sample data (safe to re-run — clears and recreates each time):

```bash
npm run seed            # sample curriculum, courses, skills, etc.
npm run seed:industry   # 6 industry roles + their skill requirements
```

Start the backend:

```bash
npm run dev
```

You should see it connect to MongoDB and listen on `http://localhost:5000`.

### Frontend

In a second terminal:

```bash
cd client
npm install
```

Create `client/.env.local`:

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
```

Start it:

```bash
npm run dev
```

Open **http://localhost:3000**.

---

## 4. Walkthrough — try it out in ~10 minutes

1. **Dashboard list** (`/`) — you'll see the seeded "B.Tech Computer Science Engineering" curriculum. Click it (or create your own with the form at the top).
2. **Overview dashboard** (`/curricula/:id`) — the command center. Health, Linter, Industry, and AI Recommendations all load here at a glance.
3. **Builder** (`/curricula/:id/builder`) — add a semester, add a course, give it a code/credits, then open it and try adding a skill, a learning outcome, an assessment, and a prerequisite pointing at another course.
4. **Knowledge Graph** (`/curricula/:id/graph`) — see your courses and skills as a visual graph. Click a node to see connections; use the filters to reveal modules/topics/outcomes/assessments.
5. **Linter** (`/curricula/:id/linter`) — see structural findings. Try creating a prerequisite cycle (Course A requires B, B requires A) and refresh — a CRITICAL finding should appear.
6. **Health** (`/curricula/:id/health`) — watch the score change as you fix or introduce issues in the Builder.
7. **Industry Alignment** (`/curricula/:id/industry`) — pick a role (e.g. Backend Engineer) and see which of its required skills your curriculum covers, partially covers, or is missing.
8. **AI Recommendations** (`/curricula/:id/recommendations`) — pick a role and see Groq-generated, evidence-linked suggestions grounded in your actual Linter/Health/Industry data.
9. **What-If Simulation** (`/curricula/:id/simulate`) — propose a change (e.g. "add a Distributed Systems course") and click **Run Simulation** to preview the Before/After impact on Health and Industry scores, *without* touching your real curriculum. Click **Apply Changes** only if you want to make it permanent.

Nothing is destructive until you explicitly click **Apply Changes** in the simulator, or make an edit directly in the Builder.

**Want a more thorough test with real sample data** (a full DBMS course build-out, a deliberately broken prerequisite cycle, triggering every warning/suggestion rule one at a time, and a full What-If simulation)? See **`TESTING_GUIDE.md`** — a step-by-step script covering every feature end to end.

---

## 5. How the scores are calculated

### 5.1 Curriculum Linter (the foundation everything else builds on)

The Linter runs ~11 deterministic rules against the curriculum data (no AI). Every finding has a **severity**:

| Severity | Meaning | Example rules |
|---|---|---|
| **CRITICAL** | Structurally broken — must be fixed | Prerequisite cycle, invalid prerequisite ordering (a prerequisite scheduled in a later or same semester), a prerequisite referencing a deleted course |
| **WARNING** | A real gap that should be reviewed | A learning outcome with no assessment, an assessment with no learning outcome, a course with no skills mapped, an orphaned skill, an empty course, orphaned modules/topics |
| **SUGGESTION** | Optimization opportunity, not a defect | Possible duplicate topics across courses, semester workload imbalance (>30% and ≥3 credits off the curriculum average), a skill only used at the topic level and not the course level |

A curriculum is "critical" specifically when it has **one or more CRITICAL-severity findings** — nothing else determines that label.

### 5.2 Curriculum Health Score (0–100)

The Health Score is a **penalty-based** model built directly from Linter findings — it never invents its own detection logic.

**Formula:**
```
score = max(0, 100 − total penalty)

Penalty per finding:
  CRITICAL   → −15 points
  WARNING    → −4 points
  SUGGESTION → −1 point
```

The same math is applied per **category** (Prerequisite, Learning Outcome, Assessment, Skill, Structure, Workload), each starting at 100 and only reduced by findings tagged with that category — so, for example, 2 WARNING skill issues = `100 − 4 − 4 = 92` for the Skill category specifically, while other categories stay untouched.

**Status thresholds** (same scale used for Industry Alignment):

| Score range | Status |
|---|---|
| 90–100 | EXCELLENT |
| 75–89 | GOOD |
| 60–74 | FAIR |
| 40–59 | NEEDS_ATTENTION |
| 0–39 | CRITICAL |

A curriculum with zero Linter findings always scores exactly 100 / EXCELLENT.

### 5.3 Industry Alignment Score (0–100)

For a chosen role (e.g. "Backend Engineer"), each required skill has a **weight** (1–10) and an **importance** (`core` / `important` / `supporting`), from a seeded reference dataset — not scraped or AI-generated.

**Matching:**
- Skill names are normalized (lowercase, trimmed, punctuation stripped) before comparing — so "REST API Design" and "rest api design" match.
- **Covered (100%)** — an exact normalized match exists in the curriculum.
- **Partial (50%)** — no exact match, but a small, explicitly hand-authored related-skill mapping applies (e.g. "Database Design" is considered partially covered by "SQL" or "MongoDB"). This is never AI-guessed.
- **Missing (0%)** — no match at all.

**Formula:**
```
score = (sum of each required skill's weight × its coverage%) / (sum of all required weights) × 100
```

Category scores (Backend, Database, Cloud, etc.) use the same weighted formula, scoped to just the skills in that category. Status thresholds are identical to the Health Score table above.

### 5.4 AI Recommendations — priority and grounding

The AI (Groq, Llama model) never invents findings — it only receives the *actual* Linter findings, Health breakdown, and Industry gaps for your curriculum and is instructed to reason only from that data.

- **Grounding check:** after the AI responds, the backend verifies every cited finding ID / skill name / health category actually exists in what was sent. Any recommendation that cites something not in the real data is silently discarded — you will never see a fabricated recommendation.
- **Priority (`HIGH` / `MEDIUM` / `LOW`) is not just trusted from the AI.** It's floored by the actual evidence a recommendation cites:
  - **HIGH** — cites a CRITICAL linter finding, a `core`-importance missing industry skill, or a health category scoring below 60.
  - **MEDIUM** — cites a WARNING finding, an `important`-importance industry gap, or a health category between 60–79.
  - **LOW** — everything else (suggestions, minor gaps).
  
  If the AI understates a recommendation's priority relative to its own cited evidence, the app raises it to match; it never lowers evidence-backed severity.
- At most **5** recommendations are ever shown, most important first.
- If the curriculum has zero issues, the AI isn't called at all — you'll just see "no major recommendations necessary."

### 5.5 What-If Simulation

The simulator loads the curriculum into an in-memory copy, applies your proposed changes (add/remove/move a course, add/remove a prerequisite or skill, change credits) to that copy only, then runs the **exact same** Linter/Health/Industry logic described above against both the original and the modified copy. The "Before → After" comparison you see is just this pipeline run twice — nothing about the scoring itself is different in simulation mode. The real curriculum in the database is untouched until you click **Apply Changes**.

---

## 6. Troubleshooting

- **"AI recommendations are temporarily unavailable"** — check `GROQ_API_KEY` is set correctly in `server/.env` and the server was restarted after adding it.
- **Empty dashboard / "curriculum not found"** — make sure you ran `npm run seed` at least once, or created a curriculum from the `/` page.
- **Industry page shows no roles** — run `npm run seed:industry`.
- **CORS errors in the browser console** — confirm `CLIENT_ORIGIN` in `server/.env` matches the URL you're loading the frontend from (default `http://localhost:3000`).
