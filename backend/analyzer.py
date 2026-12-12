"""Resume <-> job-description analysis engine.

Pure Python (standard library only), so it is easy to test and easy to swap for
an LLM-backed implementation later. `analyze_resume` returns a JSON-serialisable
dict that the React frontend renders.

Everything here is a heuristic. Scores are indicators, not a real employer ATS
score and not a prediction of interview success.
"""
from __future__ import annotations

import math
import re
from collections import Counter

# --------------------------------------------------------------------------
# Vocabulary
# --------------------------------------------------------------------------

STOP_WORDS = set(
    """
    the and for with from that this your you are was were will have has had our their they them into over under
    about using use used can may must should job role work team experience skills responsible including such
    through across more than all who what how where when why a an of to in on at as by or is be it we i not but
    also any each other within without while able etc per via new well get make
    """.split()
)

GENERIC_WORDS = set(
    """
    company ability strong excellent join looking candidate candidates opportunity position benefits salary apply
    ensure provide support help working years year plus preferred required requirements qualifications
    responsibilities responsibility knowledge understanding good great high level based related relevant various
    multiple between environment business industry day ideal successful passionate motivated seeking
    developer developers engineer engineers
    designing building developing creating writing delivering ensuring collaborating communicating
    """.split()
)

ACTION_VERBS = set(
    """
    accelerated achieved administered analyzed analysed architected automated boosted built collaborated
    configured consolidated coordinated created cut decreased delivered deployed designed developed directed
    drove eliminated enabled engineered established executed expanded generated grew guided identified implemented
    improved increased initiated integrated introduced launched led maintained managed mentored migrated modernized
    negotiated optimized orchestrated organized owned partnered planned produced programmed reduced refactored
    resolved restructured reviewed scaled secured shipped simplified solved spearheaded streamlined strengthened
    supervised tested trained transformed upgraded won wrote fixed documented processed prepared supported verified inspected
    """.split()
)

WEAK_PHRASES = [
    "responsible for",
    "duties included",
    "tasked with",
    "in charge of",
    "worked on",
    "helped with",
    "helped to",
    "assisted with",
    "assisted in",
    "involved in",
    "participated in",
    "was part of",
    "helped",
]

SKILL_TOKENS = set(
    """
    python java javascript typescript react angular vue node.js express django flask fastapi spring sql mysql
    postgresql postgres mongodb redis aws azure gcp docker kubernetes terraform git github gitlab linux html css
    sass tailwind c++ c# rust php ruby rails swift kotlin android ios tensorflow pytorch pandas numpy spark hadoop
    kafka tableau excel jira figma graphql api apis devops jenkins ansible nginx selenium cypress jest junit
    pytest salesforce sap seo crm agile scrum kanban microservices oauth json xml nosql etl bigquery snowflake
    airflow dbt looker matlab sas stata photoshop illustrator
    procurement scheduling forecasting commissioning estimating budgeting autocad solidworks scada hvac
    bookkeeping reconciliation payroll invoicing auditing logistics merchandising inventory welding machining
    maintenance inspection troubleshooting recruitment facilitation dispatching merchandising
    """.split()
)

SKILL_PHRASES = [
    "machine learning", "deep learning", "data analysis", "data science", "data engineering", "project management",
    "product management", "rest api", "ci/cd", "unit testing", "version control", "cloud computing",
    "natural language processing", "computer vision", "data visualization", "a/b testing", "customer service",
    "stakeholder management", "cross functional", "problem solving", "public speaking", "financial analysis",
    "supply chain", "social media", "content marketing", "power bi", "google analytics", "react native",
    "spring boot", "object oriented", "design patterns", "test driven development", "web development",
    "project controls", "power systems", "risk management", "cost control", "customer support",
    "quality assurance", "preventive maintenance", "inventory management", "process improvement",
    "full stack", "front end", "back end", "user experience", "user interface", "code review",
]

SECTION_ALIASES = {
    "summary": {"summary", "professional summary", "profile", "objective", "career objective", "about me"},
    "experience": {
        "experience", "work experience", "professional experience", "employment", "employment history",
        "work history", "relevant experience", "internship experience", "coop experience", "employment experience",
    },
    "education": {"education", "academic background", "academics", "education and training"},
    "skills": {"skills", "technical skills", "core skills", "core competencies", "technologies", "key skills"},
    "projects": {"projects", "personal projects", "selected projects", "side projects", "technical projects", "academic projects", "engineering projects"},
    "certifications": {"certifications", "certificates", "licenses", "licenses and certifications"},
}

SECTION_LABELS = {
    "summary": "Summary",
    "experience": "Experience",
    "education": "Education",
    "skills": "Skills",
    "projects": "Projects",
    "certifications": "Certifications",
}

SECTION_WEIGHTS = {"experience": 25, "skills": 20, "education": 15, "summary": 10, "projects": 10}

SECTION_TIPS = {
    "summary": "In two or three lines, name your target role and one result that shows your experience.",
    "experience": "Put your work history under an Experience heading, with a separate line for each contribution.",
    "education": "Add an 'Education' heading with your degree, school and graduation year.",
    "skills": "List the tools you use under a Skills heading.",
    "projects": "Projects help when experience is light. Add one or two with the result they produced.",
    "certifications": "List relevant certifications if you have them. This section is optional.",
}

TOKEN_RE = re.compile(r"[A-Za-z][A-Za-z0-9+#]*(?:[./][A-Za-z0-9+#]+)*")
SHORT_OK = {"ai", "ml", "qa", "ui", "ux", "bi", "hr", "db", "c#", "c++"}
BULLET_CHARS = "\u2022\u25cf\u25aa\u25a0\u25e6\u2023\u00b7*-\u2013\u2014"
EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE_RE = re.compile(r"(?:\+?\d[\d\s().-]{7,}\d)")
LINK_RE = re.compile(r"(?:linkedin\.com|github\.com|gitlab\.com|portfolio|behance\.net)", re.I)
YEAR_RE = re.compile(r"\b(?:19|20)\d{2}\b")
METRIC_RE = re.compile(r"([$\u00a3\u20ac])?\d[\d,]*(?:\.\d+)?\s?(%|k\b|m\b|x\b|\+)?", re.I)
PRONOUN_RE = re.compile(r"\b(?:i|my|me)\b", re.I)


# --------------------------------------------------------------------------
# Text helpers
# --------------------------------------------------------------------------

def normalize(text: str) -> str:
    return (
        text.replace("\u2019", "'")
        .replace("-", " ")
        .replace("\u2013", " ")
        .replace("\u2014", " ")
    )


def tokenize(text: str) -> list[str]:
    tokens = []
    for match in TOKEN_RE.finditer(normalize(text).lower()):
        token = match.group(0)
        if token in STOP_WORDS:
            continue
        if len(token) <= 2 and token not in SHORT_OK:
            continue
        tokens.append(token)
    return tokens


def stem(word: str) -> str:
    """Very light stemmer so 'testing', 'tested' and 'tests' all match."""
    if not word.isalpha() or len(word) < 4:
        return word
    if word.endswith("ies"):
        return word[:-3] + "y"
    if word.endswith("ing") and len(word) > 6:
        return word[:-3]
    if word.endswith("ed") and len(word) > 5:
        return word[:-2]
    if word.endswith("s") and not word.endswith(("ss", "us")) and not (word.endswith("is") and len(word) > 4):
        return word[:-1]
    return word


ACTION_STEMS = {stem(v) for v in ACTION_VERBS}
SKILL_STEMS = {stem(t) for t in SKILL_TOKENS}
GENERIC_STEMS = {stem(t) for t in GENERIC_WORDS}


def phrase_count(text_lower: str, phrase: str) -> int:
    pattern = r"(?<![a-z0-9])" + re.escape(phrase) + r"(?:s|es)?(?![a-z0-9])"
    return len(re.findall(pattern, text_lower))


def clean_line(line: str) -> str:
    return line.strip().lstrip(BULLET_CHARS + " \t").strip()


def count_metrics(text: str) -> int:
    """Count measurable details, ignoring plain years such as 2021."""
    total = 0
    for match in METRIC_RE.finditer(text):
        symbol, suffix = match.group(1), match.group(2)
        raw = match.group(0).strip()
        if YEAR_RE.fullmatch(raw) and not symbol and not suffix:
            continue
        total += 1
    return total


# --------------------------------------------------------------------------
# Job description -> weighted keywords
# --------------------------------------------------------------------------

def parse_job_zones(job: str) -> list[tuple[str, str]]:
    """Tag each line of the job post as required, preferred or other."""
    zone = "other"
    tagged = []
    for raw in job.splitlines():
        line = raw.strip()
        if not line:
            continue
        low = line.lower()
        short = len(line.split()) <= 8 and not line.startswith(tuple(BULLET_CHARS))
        if short and re.search(r"nice to have|preferred|bonus|a plus|good to have", low):
            zone = "pref"
        elif short and re.search(r"requirement|qualification|must have|what you|you have|you.ll bring|looking for|who you are|skills", low):
            zone = "req"
        elif short and re.search(r"benefit|we offer|perks|about us|about the|compensation|salary", low):
            zone = "other"
        line_zone = zone
        if re.search(r"\b(preferred|nice to have|a plus|bonus)\b", low):
            line_zone = "pref"
        elif re.search(r"\b(required|must have|must know)\b", low):
            line_zone = "req"
        tagged.append((line, line_zone))
    return tagged


def extract_job_keywords(job: str, limit: int = 28) -> list[dict]:
    zones = parse_job_zones(job)
    norm_job = normalize(job).lower()

    surface: dict[str, str] = {}
    counts: Counter = Counter()
    required: Counter = Counter()
    preferred: Counter = Counter()

    for line, zone in zones:
        for token in tokenize(line):
            key = stem(token)
            surface.setdefault(key, token)
            counts[key] += 1
            if zone == "req":
                required[key] += 1
            elif zone == "pref":
                preferred[key] += 1

    candidates: dict[str, dict] = {}
    for key, count in counts.items():
        is_skill = key in SKILL_STEMS
        if key in GENERIC_STEMS and not is_skill:
            continue
        if count < 2 and not is_skill:
            continue
        candidates[key] = {
            "key": key, "label": surface[key], "count": count, "is_skill": is_skill,
            "req": required[key], "pref": preferred[key], "phrase": False,
        }

    for phrase in SKILL_PHRASES:
        count = phrase_count(norm_job, phrase)
        if not count:
            continue
        candidates[phrase] = {
            "key": phrase, "label": phrase, "count": count, "is_skill": True,
            "req": sum(phrase_count(normalize(l).lower(), phrase) for l, z in zones if z == "req"),
            "pref": sum(phrase_count(normalize(l).lower(), phrase) for l, z in zones if z == "pref"),
            "phrase": True,
        }
        for word in phrase.split():
            part = stem(word)
            if part in candidates and not candidates[part]["phrase"] and candidates[part]["count"] <= count:
                del candidates[part]

    ranked = sorted(
        candidates.values(),
        key=lambda c: c["count"] + 3 * c["is_skill"] + 2 * min(c["req"], 2),
        reverse=True,
    )[:limit]

    line_stems = [({stem(t) for t in tokenize(line)}, normalize(line).lower(), line) for line, _ in zones]

    for item in ranked:
        if item["req"] >= 1:
            item["importance"], item["weight"] = "critical", 3
        elif item["pref"] >= 1 and item["req"] == 0:
            item["importance"], item["weight"] = "nice", 1
        else:
            item["importance"], item["weight"] = "important", 2

        item["context"] = ""
        for stems, low, original in line_stems:
            hit = phrase_count(low, item["key"]) > 0 if item["phrase"] else item["key"] in stems
            if hit:
                item["context"] = clean_line(original)
                break
    return ranked


# --------------------------------------------------------------------------
# Resume structure
# --------------------------------------------------------------------------

def detect_sections(resume: str) -> dict[str, bool]:
    found = {key: False for key in SECTION_ALIASES}
    for line in resume.splitlines():
        label = re.sub(r"[^a-z& ]", "", line.lower()).strip()
        if not label or len(label.split()) > 4:
            continue
        for key, aliases in SECTION_ALIASES.items():
            if label in aliases:
                found[key] = True
    if not any(found.values()):  # plain-text fallback for unusual layouts
        low = resume.lower()
        for key, aliases in SECTION_ALIASES.items():
            found[key] = any(alias in low for alias in aliases if len(alias) > 6)
    return found


def locate_bullets(resume: str) -> list[dict]:
    """Return achievement-style lines from Experience / Projects only.

    Summary text, skills lists, job-title lines and education are skipped so the
    feedback is never aimed at something that is not a bullet.
    """
    current = None
    marked: list[dict] = []
    unmarked: list[dict] = []
    for line_number, raw in enumerate(resume.splitlines(), start=1):
        line = raw.strip()
        if not line:
            continue
        label = re.sub(r"[^a-z& ]", "", line.lower()).strip()
        header = next((k for k, aliases in SECTION_ALIASES.items() if label in aliases), None) if len(label.split()) <= 4 else None
        if header:
            current = header
            continue
        text = clean_line(line)
        had_marker = text != line
        words = text.split()
        if text.isupper() and len(words) <= 4 and not had_marker:
            current = "other"  # an unrecognised heading such as AWARDS or LANGUAGES
            continue
        if current not in (None, "experience", "projects"):
            continue
        if len(words) < (2 if had_marker else 5) or text.isupper():
            continue
        if "@" in text or re.search(r"https?://|linkedin\.com|github\.com", text, re.I):
            continue
        location = {"text": text, "line": line_number, "section": SECTION_LABELS.get(current, "Résumé")}
        if had_marker:
            marked.append(location)
        elif len(words) >= 7 and text[0].isupper() and not (YEAR_RE.search(text) and len(words) <= 14) and text.count(",") < 2:
            unmarked.append(location)
    return marked if len(marked) >= 3 else marked + unmarked


def extract_bullets(resume: str) -> list[str]:
    return [item["text"] for item in locate_bullets(resume)]


GERUND_TO_PAST = {
    "building": "Built", "fixing": "Fixed", "managing": "Managed", "developing": "Developed", "creating": "Created",
    "testing": "Tested", "designing": "Designed", "maintaining": "Maintained", "leading": "Led", "writing": "Wrote",
    "implementing": "Implemented", "analyzing": "Analyzed", "analysing": "Analyzed", "improving": "Improved",
    "supporting": "Supported", "coordinating": "Coordinated", "running": "Ran", "deploying": "Deployed",
    "optimizing": "Optimized", "automating": "Automated", "reviewing": "Reviewed", "training": "Trained",
    "organizing": "Organized", "planning": "Planned", "migrating": "Migrated", "launching": "Launched",
}


def analyze_bullet(text: str) -> dict:
    low = text.lower()
    words = text.split()
    first = re.sub(r"[^a-z]", "", words[0].lower()) if words else ""
    weak = next((p for p in WEAK_PHRASES if re.search(r"(?<![a-z])" + re.escape(p) + r"(?![a-z])", low)), None)
    return {
        "text": text,
        "weak_phrase": weak,
        "has_verb": stem(first) in ACTION_STEMS,
        "has_metric": count_metrics(text) > 0,
        "too_long": len(words) > 32,
        "too_short": len(words) < 7,
        "first_person": bool(PRONOUN_RE.search(text)),
    }


def build_bullet_fix(info: dict) -> dict | None:
    issues, score = [], 0
    text = info["text"]

    if info["weak_phrase"]:
        issues.append(f"Weak phrase: \u201c{info['weak_phrase']}\u201d")
        score += 3
    if not info["has_verb"]:
        if not info["weak_phrase"]:  # a weak phrase already explains the missing verb
            issues.append("Does not open with a strong action verb")
        score += 2
    if not info["has_metric"]:
        issues.append("No number showing scale or outcome")
        score += 2
    if info["too_long"]:
        issues.append("Too long to scan quickly")
        score += 1
    if info["first_person"]:
        issues.append("Uses first-person wording (I, my)")
        score += 1
    if info.get("duplicate_line"):
        issues.append(f"Repeats the bullet on line {info['duplicate_line']}")
        score += 4
    if info["too_short"]:
        issues.append("Very little detail about the task")
        score += 1
    if not issues:
        return None

    rest = text
    if info["weak_phrase"]:
        rest = re.sub(re.escape(info["weak_phrase"]), "", text, count=1, flags=re.I).strip(" ,;:-")
    rest = rest.rstrip(".")
    rest_words = rest.split()
    if (info["weak_phrase"] or "").startswith(("helped", "assisted", "participated", "was part")):
        hint = f"Contributed to {rest} by [your specific action]"
    elif info["weak_phrase"] and rest_words and rest_words[0].lower() in GERUND_TO_PAST:
        rest_words[0] = GERUND_TO_PAST[rest_words[0].lower()]
        hint = " ".join(rest_words)
    elif info["weak_phrase"] and rest:
        hint = f"[Strong verb] {rest}"
    else:
        hint = rest if info["has_verb"] else f"[Your action] {rest}"

    hint += " — [who used it or what changed]" if not info["has_metric"] else ""

    steps = []
    if not info["has_verb"] or info["weak_phrase"]:
        steps.append("Start with what you did. Try “Built”, “Led” or “Reduced”.")
    if not info["has_metric"]:
        steps.append("Name the users, scope or result. Use a number when you can verify it.")
    if info["too_long"]:
        steps.append("Keep one clear outcome here. Move any separate achievement to a new bullet in your original file.")

    why = []
    if info.get("duplicate_line"):
        why.append("A repeated line uses space that could show a different contribution.")
        steps.insert(0, "Describe a different contribution here, or remove the duplicate in your source file.")
    if info["weak_phrase"] or not info["has_verb"]:
        why.append("The opening makes it harder to tell which part of the work you owned.")
    if not info["has_metric"]:
        why.append("The reader may need more context to judge the scale of your work. A concrete example can help if you don’t have figures.")
    if info["too_long"] or info["too_short"]:
        why.append("A reader needs enough detail to understand one clear contribution at a glance.")
    return {
        "original": text,
        "line": info.get("line"),
        "section": info.get("section", "Résumé"),
        "why": " ".join(why) or "Leading with the action makes your contribution easier to find.",
        "issues": issues,
        "suggestion": " ".join(steps) or "Tighten the wording and lead with the result.",
        "rewrite_hint": hint,
        "_score": score,
    }


# --------------------------------------------------------------------------
# Scoring helpers
# --------------------------------------------------------------------------

def outlook(score: int) -> dict:
    """Map the overall score onto a 3-way shortlist outlook that sums to 100."""
    yes = 100 / (1 + math.exp(-(score - 58) / 9))
    no = 100 / (1 + math.exp((score - 42) / 9))
    mid = max(0.0, 100 - yes - no)
    parts = [round(yes), round(mid), round(no)]
    parts[parts.index(max(parts))] += 100 - sum(parts)
    return {"shortlist": parts[0], "borderline": parts[1], "screened_out": parts[2]}


def verdict_for(score: int) -> dict:
    if score >= 80:
        return {"label": "Strong match", "tone": "good",
                "summary": "Your resume lines up well with this role. Polish the remaining details below."}
    if score >= 65:
        return {"label": "Good foundation", "tone": "good",
                "summary": "A handful of targeted edits could turn this into a strong application."}
    if score >= 45:
        return {"label": "Needs targeted edits", "tone": "warn",
                "summary": "You have relevant material, but the resume does not yet show it clearly for this job."}
    return {"label": "Major gaps", "tone": "bad",
            "summary": "This resume is far from the job post right now. Start with the high-priority fixes."}


def pts(value: float) -> float:
    return round(max(0.0, value), 1)


# --------------------------------------------------------------------------
# Main entry point
# --------------------------------------------------------------------------

def analyze_resume(resume: str, job: str) -> dict:
    words_total = len(resume.split())
    low_resume = normalize(resume).lower()
    resume_stems = {stem(t) for t in tokenize(resume)}

    # ---- keywords
    job_keywords = extract_job_keywords(job)
    total_weight = sum(k["weight"] for k in job_keywords) or 1
    for item in job_keywords:
        if item["phrase"]:
            item["matched"] = phrase_count(low_resume, item["key"]) > 0
        else:
            item["matched"] = item["key"] in resume_stems
    matched_weight = sum(k["weight"] for k in job_keywords if k["matched"])
    keyword_score = round(100 * matched_weight / total_weight) if job_keywords else 0

    # ---- bullets
    bullets = []
    seen_bullets = {}
    for location in locate_bullets(resume):
        bullet = {**analyze_bullet(location["text"]), **location}
        fingerprint = " ".join(bullet["text"].casefold().rstrip(".").split())
        bullet["duplicate_line"] = seen_bullets.setdefault(fingerprint, bullet["line"])
        if bullet["duplicate_line"] == bullet["line"]:
            bullet["duplicate_line"] = None
        bullets.append(bullet)
    n_bullets = len(bullets)
    with_metric = sum(b["has_metric"] for b in bullets)
    with_verb = sum(b["has_verb"] for b in bullets)
    weak_found = [b["weak_phrase"] for b in bullets if b["weak_phrase"]]
    long_count = sum(b["too_long"] for b in bullets)
    verb_ratio = with_verb / n_bullets if n_bullets else 0
    metric_ratio = with_metric / n_bullets if n_bullets else 0

    verb_part = 40 * min(1, verb_ratio / 0.8)
    metric_part = 45 * min(1, metric_ratio / 0.5)
    weak_penalty = 4 * min(5, len(weak_found))
    impact_score = round(max(0, min(100, 15 + verb_part + metric_part - weak_penalty)))

    # ---- structure
    sections = detect_sections(resume)
    has_email = bool(EMAIL_RE.search(resume))
    has_phone = any(10 <= len(re.sub(r"\D", "", match.group())) <= 15
                    for line in resume.splitlines() for match in PHONE_RE.finditer(line))
    has_link = bool(LINK_RE.search(resume))
    structure = sum(w for k, w in SECTION_WEIGHTS.items() if sections[k])
    structure += (10 if has_email else 0) + (5 if has_phone else 0) + (5 if has_link else 0)
    length_penalty = 15 if words_total < 250 else (10 if words_total > 1000 else 0)
    structure_score = max(0, min(100, structure - length_penalty))

    targeted = bool(job_keywords)
    impact_weight, structure_weight = (0.30, 0.25) if targeted else (0.55, 0.45)
    overall = round((0.45 * keyword_score if targeted else 0) + impact_weight * impact_score + structure_weight * structure_score)

    # ---- action plan (impact values reuse the scoring formulas above)
    actions: list[dict] = []

    def add(priority, category, title, detail, impact, **extra):
        actions.append({
            "id": f"a{len(actions) + 1}", "priority": priority, "category": category, "title": title,
            "detail": detail, "impact": pts(impact), **extra,
        })

    def first_line(predicate):
        return next(b["line"] for b in bullets if predicate(b))

    def kw_gain(item):
        # Discounted: you can only add keywords that are true for you.
        return 0.6 * 0.45 * 100 * item["weight"] / total_weight

    for importance, priority in (("critical", "high"), ("important", "medium")):
        missing = [k for k in job_keywords if not k["matched"] and k["importance"] == importance]
        if not missing:
            continue
        top = missing[:6]
        if importance == "critical":
            title = f"Check {len(missing)} missing term{'s' if len(missing) != 1 else ''} from the job requirements"
            detail = ("The job description mentions the following terms. "
                      "If you have this experience, describe where you used it and what changed.")
        else:
            title = f"Review {len(missing)} supporting keyword{'s' if len(missing) != 1 else ''}"
            detail = "Use the employer’s wording where it accurately describes your work."
        add(priority, "Keywords", title, detail, sum(kw_gain(k) for k in missing),
            keywords=[{"keyword": k["label"], "context": k["context"]} for k in top])

    if not has_email:
        add("high", "Contact", "Add an email address", "Put your email near your name as selectable text.", structure_weight * 10)
    if not has_phone:
        add("medium", "Contact", "Add a phone number", "Include a phone number near your email if you’re comfortable taking calls.", structure_weight * 5)
    if not has_link:
        add("low", "Contact", "Add a LinkedIn or portfolio link", "Give the reader a way to see examples of your work.", structure_weight * 5)

    section_priority = {"experience": "high", "skills": "high", "education": "medium", "summary": "medium", "projects": "low"}
    for key, weight in SECTION_WEIGHTS.items():
        if not sections[key]:
            add(section_priority[key], "Structure", f"Add a \u201c{SECTION_LABELS[key]}\u201d section", SECTION_TIPS[key], structure_weight * weight)

    if n_bullets and metric_ratio < 0.4:
        add("high" if metric_ratio < 0.2 else "medium", "Impact",
            f"Show the scale of your work ({with_metric} of {n_bullets} bullets include a number)",
            "Choose a bullet where scope or results are unclear. Describe who benefited, how large the task was, or what changed. "
            "Only use figures you can defend in an interview.",
            impact_weight * (45 - metric_part), source_line=first_line(lambda b: not b["has_metric"]))
    if weak_found:
        unique = list(dict.fromkeys(weak_found))
        add("medium", "Wording", f"Replace {len(weak_found)} weak phrase{'s' if len(weak_found) != 1 else ''}",
            "Replace vague descriptions of your duties with a verb that shows what you did.",
            impact_weight * weak_penalty, source_line=first_line(lambda b: b["weak_phrase"]),
            examples=[f"\u201c{p}\u201d" for p in unique[:5]])
    if n_bullets and verb_ratio < 0.7:
        add("medium", "Wording", "Open more bullets with a strong action verb",
            f"Only {with_verb} of {n_bullets} bullets start with one.",
            impact_weight * (40 - verb_part), source_line=first_line(lambda b: not b["has_verb"]),
            examples=["Built", "Led", "Automated", "Reduced", "Launched"])
    if long_count >= 2:
        add("low", "Wording", f"Shorten {long_count} long bullets", "Keep one idea and one result per bullet.",
            0.5, source_line=first_line(lambda b: b["too_long"]))
    if words_total < 250:
        add("high", "Length", "Check the length of your résumé", f"Only {words_total} words were detected. Add detail on your most relevant roles and results.", structure_weight * 15)
    elif words_total > 1000:
        add("medium", "Length", "Trim less relevant experience", f"{words_total} words were detected. Trim older or less relevant content to keep it focused.", structure_weight * 10)
    pronouns = sum(b["first_person"] for b in bullets)
    if pronouns >= 2:
        add("low", "Wording", "Drop first-person wording", f"{pronouns} bullets use \u201cI\u201d or \u201cmy\u201d. Start with the action instead.",
            0.3, source_line=first_line(lambda b: b["first_person"]))

    if not n_bullets:
        add("high", "Impact", "Make your contributions easier to find",
            "We could not identify achievement bullets in the extracted text. Use an Experience or Projects heading, then put each contribution on its own line with a bullet marker.", 0)
    duplicates = [b for b in bullets if b["duplicate_line"]]
    if duplicates:
        add("medium", "Wording", "Replace repeated bullets",
            "Each bullet should show a distinct contribution. Compare the repeated lines in Rewrites.",
            0, source_line=duplicates[0]["line"], examples=[f"Lines {b['duplicate_line']} and {b['line']}" for b in duplicates])
    order = {"high": 0, "medium": 1, "low": 2}
    actions.sort(key=lambda a: (order[a["priority"]], -a["impact"]))
    potential = min(92, round(overall + sum(a["impact"] for a in actions)))
    potential = max(potential, overall)

    # ---- bullet fixes
    fixes = [f for f in (build_bullet_fix(b) for b in bullets) if f]
    fixes.sort(key=lambda f: -f["_score"])
    bullet_fixes = [{k: v for k, v in f.items() if k != "_score"} for f in fixes]

    # ---- strengths
    strengths = []
    matched_n = sum(k["matched"] for k in job_keywords)
    if job_keywords and matched_n / len(job_keywords) >= 0.5:
        strengths.append(f"{matched_n} of {len(job_keywords)} key terms from the job post appear in your résumé")
    if with_metric >= 3:
        strengths.append(f"{with_metric} bullets include a number to show scale")
    if n_bullets and verb_ratio >= 0.6:
        strengths.append("Most bullets open with a strong action verb")
    if sum(sections[k] for k in ("experience", "education", "skills")) == 3:
        strengths.append("Experience, Education and Skills sections are present")
    if has_email and has_phone:
        strengths.append("Email and phone number are both present")
    if not strengths:
        strengths.append("The text in your résumé is readable")

    # ---- checks
    def status(value, good, ok):
        return "pass" if value >= good else ("warn" if value >= ok else "fail")

    core = sum(sections[k] for k in ("experience", "education", "skills"))
    checks = [
        {"label": "Contact details", "status": "pass" if has_email and has_phone else ("warn" if has_email else "fail"),
         "detail": "Email and phone found" if has_email and has_phone else ("Email found, phone missing" if has_email else "No email address found")},
        {"label": "Standard section headings", "status": status(core, 3, 2), "detail": f"{core} of 3 core sections found (Experience, Education, Skills)"},
        {"label": "Length", "status": "pass" if 350 <= words_total <= 800 else ("warn" if 250 <= words_total <= 1100 else "fail"),
         "detail": f"{words_total} words (aim for 350\u2013800)"},
        {"label": "Measurable results", "status": status(metric_ratio, 0.4, 0.2) if n_bullets else "fail",
         "detail": f"{with_metric} of {n_bullets} bullets include a number" if n_bullets else "No bullet points detected"},
        {"label": "Action verbs", "status": status(verb_ratio, 0.7, 0.4) if n_bullets else "fail",
         "detail": f"{with_verb} of {n_bullets} bullets open with a strong verb" if n_bullets else "No bullet points detected"},
        {"label": "Weak phrases", "status": "pass" if not weak_found else ("warn" if len(weak_found) <= 2 else "fail"),
         "detail": "None found" if not weak_found else f"{len(weak_found)} found"},
        {"label": "Dates", "status": "pass" if len(YEAR_RE.findall(resume)) >= 2 else "warn",
         "detail": "Employment dates detected" if len(YEAR_RE.findall(resume)) >= 2 else "Few or no dates detected. Add start and end dates to each role"},
    ]

    matched_sorted = sorted((k for k in job_keywords if k["matched"]), key=lambda k: -k["weight"])
    missing_sorted = sorted((k for k in job_keywords if not k["matched"]), key=lambda k: -k["weight"])

    resume_lines = [(i, line.strip(), normalize(line).lower(), {stem(t) for t in tokenize(line)})
                    for i, line in enumerate(resume.splitlines(), 1) if line.strip()] if job_keywords else []

    def evidence_for(item):
        if item["matched"]:
            for number, line, low, stems in resume_lines:
                if (phrase_count(low, item["key"]) if item["phrase"] else item["key"] in stems):
                    return {"line": number, "text": line}
        return None

    keyword_details = [
        {
            "keyword": k["label"], "importance": k["importance"], "count_in_job": k["count"], "matched": k["matched"],
            "context": k["context"], "evidence": evidence_for(k),
            "where": "" if k["matched"] else (
                "Add to your Skills section, then show it in a bullet" if k["is_skill"]
                else "Use it in a bullet that describes related work, if it is true"),
        }
        for k in matched_sorted + missing_sorted
    ]

    return {
        "overall_score": overall,
        "keyword_score": keyword_score,
        "impact_score": impact_score,
        "structure_score": structure_score,
        "potential_score": potential,
        "mode": "targeted" if targeted else "general",
        "job_provided": bool(job.strip()),
        "weights": {"keywords": 45 if targeted else 0, "impact": round(100 * impact_weight),
                    "structure": round(100 * structure_weight)},
        "verdict": verdict_for(overall) if targeted else {
            "label": "Strong foundation" if overall >= 75 else "Room to improve",
            "summary": "General review of your writing and résumé structure.",
            "tone": "good" if overall >= 75 else "warn",
        },
        "outlook": outlook(overall),
        "actions": actions,
        "bullet_fixes": bullet_fixes,
        "keyword_details": keyword_details,
        "keyword_coverage": {"matched": matched_n, "missing": len(job_keywords) - matched_n, "total": len(job_keywords)},
        "matched_keywords": [k["label"] for k in matched_sorted[:20]],
        "missing_keywords": [k["label"] for k in missing_sorted[:18]],
        "sections": [
            {"key": key, "label": SECTION_LABELS[key], "found": sections[key], "tip": SECTION_TIPS[key]}
            for key in SECTION_LABELS
        ],
        "checks": checks,
        "strengths": strengths[:4],
        "stats": {
            "word_count": words_total, "bullet_count": n_bullets, "bullets_with_metrics": with_metric,
            "bullets_with_action_verbs": with_verb, "weak_phrases": len(weak_found),
        },
        "word_count": words_total,
        "action_verbs": with_verb,
        "measurable_details": with_metric,
        "disclaimer": (
            "These are heuristic indicators, not an employer ATS score or a prediction of interview success. "
            "The shortlist outlook is an estimate based on how closely your resume matches this job post."
        ),
    }
