---
name: resumind-project
description: How to run, modify and extend Resumind, the AI Resume Reviewer (React + Vite frontend, FastAPI backend, rule-based analyzer). Use whenever work happens in this repo, including changing scoring rules or keyword vocabulary, adding fixes, checks, report tabs or charts, editing the light/dark theme or animations, changing the API response, running tests, or preparing the app for deployment, even if the user does not name the project.
---

# Resumind: project skill

Resumind compares a resume with a job post and returns a ranked list of what to change, keyword gaps,
bullet rewrites, an ATS checklist and a shortlist-outlook pie chart.

**Be honest about what it is.** The analysis is rule-based (keyword coverage, bullet quality, structure).
It is not an LLM and not a real employer ATS score. Never describe the scores as probabilities or as
"what an ATS will say". The UI already carries a disclaimer; keep it wherever numbers appear.

## Layout

```
backend/
  main.py          FastAPI: upload validation + text extraction (PDF, DOCX, TXT, MD)
  analyzer.py      The whole analysis engine. Standard library only.
  tests/           unittest suite + sample resume/job (samples.py)
frontend/src/
  App.jsx          Stage machine: input -> loading -> report
  components/      Header, Hero, UploadPanel, JobPanel, InputStage, LoadingStage, Icon, ThemeToggle
  components/report/  Report (summary + tabs), ScoreRing, PieChart, FixList, KeywordsTab, BulletsTab, ChecklistTab
  hooks/           useTheme (light/dark), useCountUp
  lib/             api.js (fetch + file validation), report.js (labels, summary text), sample.js (demo data)
  styles/          tokens.css (themes), base.css, input.css, report.css
app.py             Original Streamlit prototype. Legacy; do not mix with the React app.
```

## Commands

```bash
# API (http://127.0.0.1:8000, docs at /docs)
cd backend && pip install -r requirements.txt && uvicorn main:app --reload

# Web app (http://localhost:5173, /api is proxied to the API by vite.config.js)
cd frontend && npm install && npm run dev

# Checks
cd backend && python3 -m unittest discover -s . -p "test_*.py" -t .
cd frontend && npm run lint && npm run build
```

## API contract

`POST /api/review` (multipart form): `resume_file` (.pdf .docx .txt .md, max 10 MB) and `job_description`.
Returns `{ "filename": str, "analysis": {...} }`. Errors are `{ "detail": str }` with 400, 413 or 422.

`analysis` keys: `overall_score`, `keyword_score`, `impact_score`, `structure_score`, `potential_score`,
`verdict {label, tone, summary}`, `outlook {shortlist, borderline, screened_out}` (sums to 100),
`actions[]`, `bullet_fixes[]`, `keyword_details[]`, `keyword_coverage {matched, missing, total}`,
`sections[]`, `checks[]`, `strengths[]`, `stats {}`, `disclaimer`, plus the older flat keys
`matched_keywords`, `missing_keywords`, `word_count`, `action_verbs`, `measurable_details`.

**Rule:** only add fields. Never rename or remove existing ones; other clients may depend on them.

## Scoring (analyzer.py, `analyze_resume`)

`overall = 0.45 * keyword + 0.30 * impact + 0.25 * structure`

- keyword: weighted coverage of job keywords (critical = 3, important = 2, nice = 1)
- impact: share of bullets with an action verb and a measurable result, minus weak-phrase penalty
- structure: sections found (`SECTION_WEIGHTS`), contact details, length penalty

Each action's `impact` reuses these formulas, so "+N pts" stays consistent with the score. If you change a
weight or formula, update the matching action impacts and the weight labels in `Report.jsx` (`bars`).

## Common tasks

**Teach it a new skill or term.** Add to `SKILL_TOKENS` (single words, lowercase) or `SKILL_PHRASES`
(multi-word, hyphens written as spaces) in `analyzer.py`. If a useless word keeps showing up as a keyword,
add it to `GENERIC_WORDS`. Add a case to `tests/test_analyzer.py`.

**Add a new fix.** Inside `analyze_resume`, call `add(priority, category, title, detail, impact, **extra)`.
Extras `keywords=[{keyword, context}]` and `examples=[str]` are rendered by `FixList.jsx` with no frontend
change. Priority is `high`, `medium` or `low`.

**Add an ATS or format check.** Append `{label, status, detail}` to `checks` (status: `pass`, `warn`, `fail`).
`ChecklistTab` renders it automatically.

**Add a report tab.** Create the component in `components/report/`, then register it in `Report.jsx`
in both `tabs` and `panels`. Tab panels re-animate because their `key` changes.

**Change the brand colour or theme.** Edit variables in `styles/tokens.css`, for both `[data-theme='light']`
and `[data-theme='dark']`. Use only variables in component CSS, never hard-coded colours. Chart colours are
`--chart-good`, `--chart-warn`, `--chart-bad`. There are no purple gradients by design; keep it that way.

**Add an icon.** Add a path to `PATHS` in `components/Icon.jsx` (24x24, stroke style).

**Add an animation.** Write CSS keyframes. Stagger lists with the `--i` custom property. Every animation must
degrade under `prefers-reduced-motion`; the global rule is at the bottom of `base.css`, and anything with a
long delay or infinite loop needs an explicit override (see `.bar.hit` and `.beam` in `input.css`).

**Add an LLM layer (optional).** Keep `analyzer.py` deterministic and testable. Put model calls in a separate
module, merge results into the same `analysis` shape, and fall back to the rule-based output on any error.
Read the API key from an environment variable; never ship it in the frontend.

## Conventions and gotchas

- `analyzer.py` imports only the standard library. Keep it that way so tests run without installing anything.
- Suggestions must never invent experience. Rewrite hints use placeholders such as `[Strong verb]` and
  `[add result: %, $, time saved or scale]`. Keep that pattern.
- Theme: `data-theme` on `<html>`, saved in `localStorage` under `resumind-theme`. An inline script in
  `index.html` sets it before first paint to avoid a flash. `useTheme` adds `theme-switching` briefly for the fade.
- Charts are plain SVG. Ring and pie arcs animate through the CSS variables `--c` (circumference) and `--len`
  (arc length); the SVG attribute holds the final dash array. Do not add a chart library.
- UI copy uses the original British spelling ("Analyse"). Keep new copy consistent.
- Icons-only buttons need `aria-label`. Collapsed fix cards use `inert` so hidden content is not focusable.
- Years such as 2021 are not counted as measurable results (`count_metrics`).

## Before deploying

1. Replace `allow_origins=["*"]` in `backend/main.py` with the real frontend URL.
2. Set `VITE_API_URL` for the frontend build.
3. Add rate limiting and a privacy policy. Resumes are personal data; the API does not store files, so do
   not add logging of resume text.
4. Run the tests, `npm run lint` and `npm run build`.
