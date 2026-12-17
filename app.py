import os, re, json
from collections import Counter
from pathlib import Path
import streamlit as st
from pypdf import PdfReader
from docx import Document
from openai import OpenAI

st.set_page_config(page_title="AI Resume Reviewer", page_icon="🧠", layout="wide")
# page styling
st.markdown("""<style>
.block-container{max-width:1150px;padding-top:2rem}
.hero{padding:2rem 2.3rem;border-radius:24px;background:linear-gradient(135deg,#07111d,#10364a,#08708a);color:white;margin-bottom:1.3rem}
.hero h1{font-size:3rem;margin:0}.hero p{color:#c9e9f0}
.metric{border:1px solid #d9e2ec;border-radius:16px;padding:1rem;text-align:center;background:#f8fbfd;color:#07111d}
.metric b{display:block;font-size:2rem}.metric span{font-size:.78rem;color:#607080}
</style>""", unsafe_allow_html=True)

stop=set("""the and for with from that this your you are was were will have has had our their they them into over under about using use used can may must should job role work team experience skills responsible including such through across more than all who what how where when why a an of to in on at as by or is be it we i""".split())
short=["ai","ml","ui","ux","qa","js","ts","c#"]  # keep these
verbs="built developed designed implemented created led improved automated analyzed optimized delivered launched deployed programmed managed engineered tested integrated".split()

def getTxt(f):
    ext=Path(f.name).suffix.lower()
    if ext==".pdf":
        return "\n".join([p.extract_text() or "" for p in PdfReader(f).pages])
    elif ext==".docx":
        d=Document(f); out=[p.text for p in d.paragraphs if p.text.strip()]
        for t in d.tables:
          for r in t.rows: out.append(" | ".join(c.text for c in r.cells))
        return "\n".join(out)
    else:
        return f.getvalue().decode("utf-8","ignore")

def words(s):
    res=[]
    for w in re.findall(r"[a-z][a-z0-9+#.-]+", s.lower()):
        w=w.rstrip(".-")  # "python." -> "python"
        if w not in stop and (len(w)>2 or w in short): res.append(w)
    return res

def local_chk(cv,jd):
    cvw=words(cv)
    keys=[k for k,_ in Counter(words(jd)).most_common(50)]
    hit=[k for k in keys if k in cvw]; miss=[k for k in keys if k not in cvw]
    acts=len([w for w in cvw if w in verbs])
    nums=len(re.findall(r"\b\d+(?:\.\d+)?%?\b",cv))
    secs=0
    for s in ["education","experience","projects","skills","certifications"]:
        if s in cv.lower(): secs+=1
    kw=min(100, round(100*len(hit)/max(1,min(len(keys),30))))  # max 100
    imp=min(100, 35+acts*4+min(nums,8)*6)
    struct=min(100, secs*20+10)
    total=round(.45*kw+.30*imp+.25*struct)
    return total,kw,imp,struct,hit[:20],miss[:18],nums,acts

def ai_chk(cv,jd,mdl):
    key=os.getenv("OPENAI_API_KEY")
    if not key: return None,"OPENAI_API_KEY is not set."
    prompt="""Act as a technical recruiter reviewing a resume for a job. Do not invent experience.
Return ONLY JSON with: summary, strengths, gaps, keywords_to_consider, bullet_rewrites,
project_ideas, interview_topics, ats_notes. bullet_rewrites must contain original, rewrite, reason.
RESUME:
%s
JOB:
%s""" % (cv[:30000], jd[:30000])
    try:
        out=OpenAI(api_key=key).responses.create(model=mdl,input=prompt).output_text
        return json.loads(out[out.find("{"):out.rfind("}")+1]),""  # trim junk
    except Exception as e: return None,"AI review failed: "+str(e)

def bullets(title,items):
    st.markdown(title)
    for x in items: st.markdown("- {}".format(x))

st.markdown("""<div class="hero"><h1>🧠 AI Resume Reviewer</h1>
<p>Upload a resume, paste a job description, and get a practical recruiter-style review of keywords,
impact, gaps, bullet points, and interview preparation.</p></div>""",unsafe_allow_html=True)

with st.sidebar:
    st.header("Settings")
    mdl=st.text_input("AI model","gpt-5.6-luna")
    st.caption("Local analysis works without an API key. AI review uses OPENAI_API_KEY.")
    st.caption("Never commit an API key to GitHub.")

c1,c2=st.columns(2)
with c1: rf=st.file_uploader("1. Upload resume",type=["pdf","docx","txt","md"])
with c2: jd=st.text_area("2. Paste job description",height=230)

if rf and jd.strip():
    try: cv=getTxt(rf)
    except Exception as e:
        st.error("Couldn't read that file: "+str(e)); st.stop()
    if not cv.strip():
        st.error("No text found. If this is a scanned PDF, upload a text-based one."); st.stop()
    st.success("Loaded %s • %s words" % (rf.name, format(len(cv.split()), ",")))

    if st.button("🔎 Review Resume",type="primary",use_container_width=True):
        total,kw,imp,struct,hit,miss,nums,acts=local_chk(cv,jd)
        st.subheader("Resume health check")
        cols=st.columns(4)
        lbls=["Overall heuristic","Keyword match","Impact signals","Structure"]
        for col,n,lbl in zip(cols,[total,kw,imp,struct],lbls):
            col.markdown('<div class="metric"><b>%s</b><span>%s</span></div>' % (n,lbl),unsafe_allow_html=True)
        st.caption("Heuristic signals only — not a real employer ATS score or an interview prediction.")
        a,b=st.columns(2)
        with a:
            st.markdown("### Keywords found"); st.write(", ".join(hit) or "None detected")
        with b:
            st.markdown("### Keywords to inspect"); st.write(", ".join(miss) or "No obvious gaps")
        if nums<3: st.warning("Consider adding truthful measurable evidence: users, $, %, counts, time saved, performance, or scope.")
        if acts<5: st.warning("Consider stronger action verbs at the start of bullets.")

        st.divider()
        st.subheader("🤖 AI recruiter review")
        data,err=ai_chk(cv,jd,mdl)
        if err: st.info(err+" Local analysis is still available above.")
        else:
            st.markdown("**Summary:** "+str(data.get("summary","")))
            x,y=st.columns(2)
            with x:
                bullets("**Strengths**",data.get("strengths",[]))
                bullets("**Gaps**",data.get("gaps",[]))
            with y:
                bullets("**Keywords to consider**",["`%s`" % k for k in data.get("keywords_to_consider",[])])
                bullets("**Interview topics**",data.get("interview_topics",[]))
            st.markdown("### Bullet rewrites")
            for it in data.get("bullet_rewrites",[]):
                with st.expander(str(it.get("original","Original"))):
                    st.markdown("**Rewrite:** "+str(it.get("rewrite","")))
                    st.caption(it.get("reason",""))
            bullets("### Project ideas",data.get("project_ideas",[]))
            bullets("### ATS notes",data.get("ats_notes",[]))
else:
    st.info("Upload a resume and paste a job description to start.")
    st.markdown("### V2 roadmap\n- PDF report export\n- Keyword highlighting\n- Resume version comparison\n- Job history\n- Portfolio/GitHub project recommendations\n- Unit tests and deployment")
