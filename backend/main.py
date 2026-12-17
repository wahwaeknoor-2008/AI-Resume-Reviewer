from pathlib import Path
from io import BytesIO
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from docx import Document
from pypdf import PdfReader
from analyzer import analyze_resume

app=FastAPI(title="AI Resume Reviewer API", version="3.0.0")

# lock this to the frontend url before deploying
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=False,
    allow_methods=["*"], allow_headers=["*"])

okTypes=[".pdf",".docx",".txt",".md"]

def extract_text(fname, data):
    ext=Path(fname).suffix.lower()
    try:
        if ext==".pdf":
            return "\n".join(p.extract_text() or "" for p in PdfReader(BytesIO(data)).pages)
        if ext==".docx":
            d=Document(BytesIO(data))
            out=[p.text for p in d.paragraphs if p.text.strip()]
            # tables too
            for t in d.tables:
              for r in t.rows: out.append(" | ".join(c.text for c in r.cells))
            return "\n".join(out)
        if ext in [".txt",".md"]: return data.decode("utf-8", errors="replace")
    except Exception as e:
        raise HTTPException(422, "We couldn’t read this file. Try exporting it again or paste the résumé text.") from e
    raise HTTPException(400, "Supported formats: PDF, DOCX, TXT and MD.")

# serve the built frontend if it's there
webDir=Path(__file__).resolve().parents[1]/"frontend"/"dist"
if webDir.is_dir():
    static_files=StaticFiles(directory=webDir/"assets")
    app.mount("/assets", GZipMiddleware(static_files, minimum_size=1024, compresslevel=5), name="assets")

@app.get("/")
def home(req: Request):
    if webDir.is_dir() and "text/html" in req.headers.get("accept",""): return FileResponse(webDir/"index.html")
    return {"message":"AI Resume Reviewer API is running!", "docs":"/docs"}

@app.get("/health")
def health(): return {"status":"healthy"}

@app.post("/api/review")
async def review_resume(resume_file: UploadFile=File(...), job_description: str=Form("")):
    fname=resume_file.filename or ""
    if Path(fname).suffix.lower() not in okTypes:
        raise HTTPException(400, "Please upload a PDF, DOCX, TXT or MD file.")

    # read 1 byte past 10mb so we can tell if it's too big
    data=await resume_file.read(10*1024*1024+1)
    if not data: raise HTTPException(400, "The file is empty.")
    if len(data)>10*1024*1024: raise HTTPException(413, "Maximum resume size is 10 MB.")

    txt=extract_text(fname, data)
    if not txt.strip():
        raise HTTPException(422, "No readable text found. For scans, use text recognition first or paste the text.")

    res=analyze_resume(txt, job_description)
    return {"filename": fname, "analysis": res, "resume_text": txt}
