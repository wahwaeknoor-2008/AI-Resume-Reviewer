# Resumind Review Studio

An interactive résumé reviewer by Eknoor Wadhwa. Upload a PDF, DOCX, TXT or Markdown résumé, or paste plain text. Add a job description to compare your wording with the posting. The sample uses the same analysis engine as uploaded résumés.

## Open the app on macOS or Linux

Unzip the project and open a terminal in the folder containing this README. With Python 3.10 or later installed, run the following command.

```bash
bash start.sh
```

Open **http://127.0.0.1:8000** in your browser. The first run downloads Python packages into a project-local virtual environment. The ZIP includes the compiled frontend and its fonts. Node is only required when building the frontend from source. Stop the server with Ctrl+C. On systems that package it separately, install the Python venv module before running the script.

### Windows PowerShell

```powershell
py -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
.\.venv\Scripts\python -m uvicorn main:app --app-dir backend --port 8000
```

Open the same address. Run these commands from the unzipped project folder.

### GitHub Codespaces

Place the project contents at the repository root, including the .devcontainer folder. Create or rebuild the Codespace, then open **Resumind Studio** on port **8000** from the Ports panel. To check startup, read `/tmp/resumind-start.log`. If you need to restart the app manually, run `bash start.sh` in the project folder. Setup may take a minute on the first launch.

## Try the revision workflow

1. Open **View sample report**, or submit your own résumé. For scanned PDFs, paste OCR text.
2. Open a finding in **Fix list**. Follow its link to the relevant evidence. Check **Reviewed** to track what you have read in this report.
3. In **Rewrites**, choose a bullet. Edit the original or start from the rewrite prompt. Replace bracketed prompts with genuine details.
4. Select **Recheck edits** to analyze the revised résumé. Compare the score and flagged-bullet counts, then use **Download revised text** to download the plain-text draft. Transfer your changes into the formatted document.
5. Use **Print / PDF** for the complete report, including findings from all four tabs.

Scores reflect word patterns and document structure. For a posting with recognized terms, keyword coverage contributes 45%, writing impact 30%, and structure 25%. A general review uses 55% impact and 45% structure. Keyword checks detect wording and cannot verify proficiency. No API key is needed. The server discards uploaded files after processing. Refreshing the page clears review content. Theme and motion preferences are stored on the device.

## Develop the project

Use Python 3.10+ and Node 22.12+ (or Node 24). The Python API and Vite development server run in separate terminals.

```bash
# Terminal 1, from the project root
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
python -m uvicorn main:app --app-dir backend --reload
```

```bash
# Terminal 2, from the project root
cd frontend
npm ci
npm run dev
```

Open the Vite address printed in the terminal. Its proxy sends API calls to port 8000. To refresh the bundled production interface after source changes, run `npm run build` from frontend. Restart the Python server if it was started before the first build.

## Checks and entry points

To verify the built app, try a sample report and a general review with pasted text. Follow a finding to Rewrites, change two lines, switch tabs and recheck. Verify the revised text and printed report. Repeat with a narrow viewport, keyboard navigation, dark mode and reduced motion.

- Backend tests — from backend, run `python -m unittest discover -s tests`.
- Frontend — from frontend, run `npm test`, `npm run lint` and `npm run build`.
- backend/analyzer.py contains the scoring rules, evidence locations and rewrite diagnostics.
- backend/main.py exposes POST /api/review and serves the compiled web app. The multipart request accepts resume_file and an optional job_description. Responses include filename, resume_text and analysis.
- frontend/src contains the React studio, editorial illustration and interactive report.
- app.py is the original Streamlit prototype. To use that version separately, install the root requirements.txt and run `streamlit run app.py`. The React studio runs through start.sh.
- For a split frontend/API deployment set VITE_API_URL at build time and configure CORS for the frontend origin.
