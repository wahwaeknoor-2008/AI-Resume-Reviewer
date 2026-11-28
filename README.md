# Resumind: AI Resume Reviewer

Compares a resume with a job post and tells the user exactly what to change.

## What it does
- Upload a PDF, DOCX, TXT or MD resume and paste a job description
- **Ranked fix list**: every change is prioritised (high / medium / low) with the points it can add
- **Keyword gaps**: must-have vs nice-to-have terms, with the exact line of the job post that asks for each
- **Bullet fixes**: weak phrases, missing numbers and weak verbs flagged, with a concrete rewrite shape
- **Shortlist outlook**: pie chart estimating how the resume fares in a first screen
- ATS and format checklist, section detection, score breakdown and a "potential score" after fixes
- Light and dark mode switch, animated report, print-to-PDF, copy summary, one-click sample review

## Project layout
```
backend/
  main.py            FastAPI app: file upload + text extraction
  analyzer.py        Analysis engine (standard library only)
  tests/             Unit tests for the engine
frontend/
  src/App.jsx        Stage flow: input -> loading -> report
  src/components/    Header, Hero, upload/job panels, report tabs, charts
  src/hooks/         useTheme (light/dark), useCountUp
  src/lib/           API client, sample data, report helpers
  src/styles/        tokens.css (themes), base.css, input.css, report.css
app.py               Original Streamlit prototype (kept for reference)
```

## Run locally
```bash
# 1) API
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload          # http://127.0.0.1:8000

# 2) Web app (new terminal)
cd frontend
npm install
npm run dev                        # http://localhost:5173
```
Run the tests with `cd backend && python3 -m unittest discover -s . -p "test_*.py" -t .`

## Before you deploy
- In `backend/main.py`, replace `allow_origins=["*"]` with your frontend URL.
- Set `VITE_API_URL` in the frontend environment to your deployed API URL.
- Add rate limiting and a privacy policy. Resumes are personal data.

## Important
The review is rule-based: it measures keyword coverage, bullet quality and structure. Scores are
heuristic signals, not a real employer ATS score. The shortlist outlook is an estimate from those
signals, not a prediction. The interface says so wherever the numbers appear.
