from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from docx import Document
from pypdf import PdfReader
from io import BytesIO

from analyzer import analyze_resume

app = FastAPI(title="AI Resume Reviewer API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict this to the frontend URL before deployment.
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

def extract_text(filename: str, content: bytes) -> str:
    extension = Path(filename).suffix.lower()

    try:
        if extension == ".pdf":
            reader = PdfReader(BytesIO(content))
            return "\n".join(page.extract_text() or "" for page in reader.pages)

        if extension == ".docx":
            document = Document(BytesIO(content))
            parts = [p.text for p in document.paragraphs if p.text.strip()]

            for table in document.tables:
                for row in table.rows:
                    parts.append(" | ".join(cell.text for cell in row.cells))

            return "\n".join(parts)

        if extension in {".txt", ".md"}:
            return content.decode("utf-8", errors="replace")

    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail="We couldn’t read this file. Try exporting it again or paste the résumé text."
        ) from exc

    raise HTTPException(
        status_code=400,
        detail="Supported formats: PDF, DOCX, TXT and MD."
    )


WEB_BUILD = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if WEB_BUILD.is_dir():
    assets = StaticFiles(directory=WEB_BUILD / "assets")
    app.mount("/assets", GZipMiddleware(assets, minimum_size=1024, compresslevel=5), name="assets")

@app.get("/")
def home(request: Request):
    if WEB_BUILD.is_dir() and "text/html" in request.headers.get("accept", ""):
        return FileResponse(WEB_BUILD / "index.html")

    return {
        "message": "AI Resume Reviewer API is running!",
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/api/review")
async def review_resume(
    resume_file: UploadFile = File(...),
    job_description: str = Form(""),
):
    allowed_types = {".pdf", ".docx", ".txt", ".md"}
    filename = resume_file.filename or ""

    if Path(filename).suffix.lower() not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF, DOCX, TXT or MD file."
        )

    content = await resume_file.read(10 * 1024 * 1024 + 1)

    if not content:
        raise HTTPException(status_code=400, detail="The file is empty.")

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Maximum resume size is 10 MB."
        )

    resume_text = extract_text(filename, content)

    if not resume_text.strip():
        raise HTTPException(
            status_code=422,
            detail="No readable text found. For scans, use text recognition first or paste the text."
        )

    results = analyze_resume(resume_text, job_description)

    return {
        "filename": filename,
        "analysis": results,
        "resume_text": resume_text,
    }