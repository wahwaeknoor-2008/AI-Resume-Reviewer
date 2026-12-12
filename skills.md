---
name: resumind-project
description: How to run, modify and extend Resumind, the AI Resume Reviewer (React + Vite frontend, FastAPI backend, rule-based analyzer). Use whenever work happens in this repo, including changing scoring rules or keyword vocabulary, adding fixes, checks, report tabs or charts, editing the light/dark theme or animations, changing the API response, running tests, or preparing the app for deployment, even if the user does not name the project.
---

# Resumind: project skill

Resumind compares a resume with a job post and returns a ranked list of what to change, keyword gaps,
a line-based rewrite workshop, and structure checks. A general review is available without a job posting.

**Be honest about what it is.** The analysis is rule-based (keyword coverage, bullet quality, structure).
It is not an LLM and not a real employer ATS score. Never describe the scores as probabilities or as
"what an ATS will say". The interface describes the editing score and its weights. The older outlook field remains available to API clients.

## Layout

```
backend/
  main.py          FastAPI: upload validation + text extraction (PDF, DOCX, TXT, MD)
  analyzer.py      The whole analysis engine. Standard library only.
  tests/           unittest suite + sample resume/job (samples.py)
frontend/src/
  App.jsx          Stage machine: input -> loading -> report
  components/      Header, Hero, UploadPanel, JobPanel, InputStage, LoadingStage, Icon
  components/report/  Report (summary + tabs), FixList, KeywordsTab, BulletsTab, ChecklistTab
  hooks/           useTheme (light/dark)
  lib/             api.js (fetch + file validation), report.js (labels, summary text), sample.js (demo data)
  styles/          base.css (themes and controls), input.css, report.css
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
cd frontend && npm test && npm run lint && npm run build
```

## API contract

`POST /api/review` (multipart form): `resume_file` (.pdf .docx .txt .md, max 10 MB) and optional `job_description`.
Returns `{ "filename": str, "resume_text": str, "analysis": {...} }`. Bullet locations are one-based lines in resume_text. Rewrites must use the line as well as the original text to distinguish duplicates. Errors are `{ "detail": str }` with 400, 413 or 422.

`analysis` keys: `overall_score`, `keyword_score`, `impact_score`, `structure_score`, `potential_score`,
`verdict {label, tone, summary}`, `outlook {shortlist, borderline, screened_out}` (sums to 100),
`actions[]`, `bullet_fixes[]`, `keyword_details[]`, `keyword_coverage {matched, missing, total}`,
`sections[]`, `checks[]`, `strengths[]`, `stats {}`, `disclaimer`, plus the older flat keys
`matched_keywords`, `missing_keywords`, `word_count`, `action_verbs`, `measurable_details`.

**Rule:** only add fields. Never rename or remove existing ones; other clients may depend on them.

## Scoring (analyzer.py, `analyze_resume`)

With detected job terms, `overall = 0.45 * keyword + 0.30 * impact + 0.25 * structure`. General reviews use `0.55 * impact + 0.45 * structure`. The API returns the weights and review mode.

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
change. For wording and impact fixes, source_line opens the corresponding bullet in Rewrites. Priority is `high`, `medium` or `low`.

**Add an ATS or format check.** Append `{label, status, detail}` to `checks` (status: `pass`, `warn`, `fail`).
`ChecklistTab` renders it automatically.

**Add a report tab.** Create the component in `components/report/`, then register it in `Report.jsx`
in both `TABS` and `panels`. Include its findings in PrintDetails.jsx.

**Change the brand colour or theme.** Edit semantic colours in styles/base.css. The illustration and form layout live in styles/input.css.

**Add an icon.** Add a path to `PATHS` in `components/Icon.jsx` (24x24, stroke style).

**Add an animation.** Use CSS transforms. Honour the system reduced-motion preference and the user's motion switch. Layout and controls must remain usable with motion turned off.

**Add an LLM layer (optional).** Keep `analyzer.py` deterministic and testable. Put model calls in a separate
module, merge results into the same `analysis` shape, and fall back to the rule-based output on any error.
Read the API key from an environment variable; never ship it in the frontend.

## Conventions and gotchas

- `analyzer.py` imports only the standard library. Keep it that way so tests run without installing anything.
- Suggestions must never invent experience. Rewrite hints use placeholders such as `[Strong verb]` and
  `[add result: %, $, time saved or scale]`. Keep that pattern.
- Theme: `data-theme` on `<html>`, saved in `localStorage` under `resumind-theme`. An inline script in
  `index.html` sets it before first paint to avoid a flash. `useTheme` adds `theme-switching` briefly for the fade.
- Summary bars display values and scoring weights alongside the visuals.
- Icon-only buttons need accessible names. Keep hidden report panels out of the tab order.
- Years such as 2021 are not counted as measurable results (`count_metrics`).

## Before deploying

1. Replace `allow_origins=["*"]` in `backend/main.py` with the real frontend URL.
2. Set `VITE_API_URL` for the frontend build.
3. Add rate limiting and a privacy policy. Resumes are personal data; the API does not store files, so do
   not add logging of resume text.
4. Run the tests, `npm run lint` and `npm run build`.
