import ast, io, re, sys, tokenize

# old:new, local variables only, so imports and JSON keys stay the same
NAMES = dict(p.split(":") for p in """
tokens:toks match:m token:tok pattern:pat total:tot symbol:sym suffix:suf tagged:tg zones:zns
norm_job:njob surface:surf counts:cnts count:cnt required:reqd preferred:prefd candidates:cands
is_skill:isSkill ranked:rk line_stems:lstems original:orig marked:mk unmarked:unmk line_number:ln
had_marker:hasMark header:hdr current:cur location:loc issues:probs rest_words:rw steps:stps
words_total:wc low_resume:lowRes resume_stems:rstems job_keywords:jkw total_weight:totW
matched_weight:matchW keyword_score:kwScore bullets:blts seen_bullets:seen fingerprint:fp
n_bullets:nb with_metric:nMetric with_verb:nVerb weak_found:weak_hits long_count:longN
verb_ratio:vr metric_ratio:mr verb_part:vp metric_part:mp weak_penalty:pen impact_score:impScore
sections:secs has_email:email_ok has_phone:phone_ok has_link:link_ok structure:struct_raw
length_penalty:lpen structure_score:structScore targeted:tgt impact_weight:wImp
structure_weight:wStruct overall:ovr actions:acts strengths:goods matched_n:nMatch
matched_sorted:got missing_sorted:miss resume_lines:rlines keyword_details:kwd fixes:fx
bullet_fixes:bfx duplicates:dups pronouns:npro importance:imp
""".split())

RESUME = """Jane Doe
jane@x.com 519 555 0100 github.com/jane
Experience
- Responsible for testing Python code for 3 apps
- I built a REST API used by 200 users
- Helped with documentation
- Helped with documentation
Education
BSc Computer Science 2024 - 2026
Skills
Python, SQL, Git
"""
JOB = """Requirements
Python and SQL experience with unit testing
Nice to have
Docker and AWS
"""


def no_fstrings(src):
    data = src.encode()
    starts = [0]
    for line in data.splitlines(True): starts.append(starts[-1] + len(line))
    edits = []
    for node in ast.walk(ast.parse(src)):
        if not isinstance(node, ast.JoinedStr): continue
        txt, args = "", []
        for part in node.values:
            if isinstance(part, ast.Constant):
                txt += part.value.replace("{", "{{").replace("}", "}}")
            else:
                txt += "{}"
                args.append(ast.unparse(part.value))
        a = starts[node.lineno - 1] + node.col_offset
        b = starts[node.end_lineno - 1] + node.end_col_offset
        edits.append((a, b, ("%r.format(%s)" % (txt, ", ".join(args))).encode()))
    for a, b, new in sorted(edits, reverse=True):
        data = data[:a] + new + data[b:]
    return data.decode()


def short_comments(src):
    lines = src.splitlines(True)
    docs = []
    for node in ast.walk(ast.parse(src)):
        if isinstance(node, (ast.Module, ast.FunctionDef)) and ast.get_docstring(node):
            docs.append((node.body[0], ast.get_docstring(node)))
    for stmt, doc in sorted(docs, key=lambda d: -d[0].lineno):
        note = doc.split("\n")[0].rstrip(".").lower()
        lines[stmt.lineno - 1:stmt.end_lineno] = [" " * stmt.col_offset + "# " + note + "\n"]
    src = re.sub(r"(?m)^[ \t]*# -{5,}\n", "", "".join(lines))
    return re.sub(r"(?m)^([ \t]*)# (?:-+ )?(.*)$", lambda m: m[1] + "# " + m[2].lower(), src)


def rename(src):
    toks = list(tokenize.generate_tokens(io.StringIO(src).readline))
    lines = src.splitlines(True)
    depth, edits = 0, []
    for i, t in enumerate(toks):
        if t.string in ("(", "[", "{"): depth += 1
        elif t.string in (")", "]", "}"): depth -= 1
        if t.type != tokenize.NAME or t.string not in NAMES: continue
        if toks[i - 1].string == "." or (depth and toks[i + 1].string == "="): continue
        edits.append((t.start, t.end, NAMES[t.string]))
    for (row, a), (_, b), new in reversed(edits):
        lines[row - 1] = lines[row - 1][:a] + new + lines[row - 1][b:]
    return "".join(lines)


def squash(src):
    src = re.sub(r"(?m)^([ \t]*(?:el)?if [^\n]*:)\n[ \t]+(continue|return [^\n]*)$", r"\1 \2", src)
    src = re.sub(r"(?m)^([ \t]*[A-Za-z_]\w*) = ", r"\1=", src)
    return re.sub(r"\n\n\n+", "\n\n", src)


def run(code):
    ns = {"__name__": "check"}
    exec(compile(code, "check", "exec"), ns)
    return ns["analyze_resume"](RESUME, JOB)


if __name__ == "__main__":
    path = sys.argv[1]
    old = open(path, encoding="utf-8").read()
    new = squash(rename(short_comments(no_fstrings(old))))
    same = run(old) == run(new)
    out = path[:-3] + "_casual.py"
    if same:
        open(out, "w", encoding="utf-8").write(new)
        print("Same output on the sample. Saved %s" % out)
    else:
        print("Output changed, so nothing was saved.")
