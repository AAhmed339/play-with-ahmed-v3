"""Build a cleaned, validated question bank (data/bank.js) from the original project's JSON.

Usage: python -I build_bank.py <orig_dir> <out_js>
"""
import json, re, sys, random
from collections import defaultdict

orig, out = sys.argv[1], sys.argv[2]
qs = json.load(open(f"{orig}/assets/questions.json", encoding="utf-8"))
ob = json.load(open(f"{orig}/assets/original-bank.json", encoding="utf-8"))

DIAC = re.compile(r"[ً-ْٰـ]")
def norm(s):
    s = DIAC.sub("", str(s)).strip()
    s = re.sub("[أإآٱ]", "ا", s)
    s = s.replace("ة", "ه").replace("ى", "ي").replace("ؤ", "و").replace("ئ", "ي")
    return re.sub(r"\s+", " ", s)

def strip_al(w):
    w = norm(w)
    return w[2:] if w.startswith("ال") and len(w) > 3 else w

LET_N = {"ا": "ا", "أ": "ا", "إ": "ا", "آ": "ا", "ه": "ه", "ة": "ه"}

def fix_grammar(q):
    q = re.sub(r"\b2 ساعات", "ساعتين", q)
    q = re.sub(r"\b2 أيام", "يومين", q)
    q = re.sub(r"\b2 دقائق", "دقيقتين", q)
    q = re.sub(r"\b2 أسابيع", "أسبوعين", q)
    q = re.sub(r"\b2 سنوات", "سنتين", q)
    q = re.sub(r"\b1 (ساعات|أيام|دقائق|أسابيع|سنوات)", lambda m: {"ساعات":"ساعة واحدة","أيام":"يوم واحد","دقائق":"دقيقة واحدة","أسابيع":"أسبوع واحد","سنوات":"سنة واحدة"}[m.group(1)], q)
    return q

stats = defaultdict(int)
seen = set()
def item(x, **extra):
    q = fix_grammar(x["q"].strip())
    key = norm(q)
    if key in seen:
        stats["dup"] += 1
        return None
    seen.add(key)
    d = {"q": q, "a": str(x["a"]).strip(), "d": x.get("difficulty", "medium")}
    al = [a for a in x.get("aliases", []) if a]
    if al: d["al"] = al
    d.update(extra)
    return d

bank = {"quiz": [], "letters": defaultdict(list), "link": [], "proverb": [], "truefalse": [],
        "who": [], "career": [], "estimate": [], "islamic": []}

QUIZ_CATS = {"جغرافيا": "جغرافيا", "علوم": "علوم", "رياضيات": "رياضيات", "قياس": "قياس", "هندسة": "هندسة"}
science_kept = 0
for x in qs:
    c = x["category"]
    if c == "حروف":
        L = x["letter"]; a = strip_al(x["a"]); ln = LET_N.get(L, L)
        if not a or a[0] != norm(ln):
            stats["letter_mismatch"] += 1; continue
        it = item(x)
        if it: bank["letters"][L].append(it)
    elif c in QUIZ_CATS:
        # science bank is 216 near-identical atomic-number items; keep a varied sample only
        if c == "علوم":
            nums = [int(n) for n in re.findall(r"\d+", x["q"] + " " + str(x["a"]))]
            if not nums or max(nums) > 30:
                stats["science_obscure_dropped"] += 1; continue
        it = item(x, c=QUIZ_CATS[c])
        if it: bank["quiz"].append(it)
    elif c == "islamic":
        it = item(x, c="إسلاميات")
        if it: bank["islamic"].append(it)
    elif c in ("link", "proverb", "truefalse"):
        it = item(x)
        if it: bank[c].append(it)
    elif c == "who":
        m = re.match(r"من أنا؟.*?التلميحات:\s*(.*)", x["q"])
        if not m: stats["who_bad"] += 1; continue
        clues = [s.strip() for s in m.group(1).split("؛") if s.strip()]
        it = item(x, clues=clues)
        if it: it["q"] = "من أنا؟"; bank["who"].append(it)

for x in ob["career"]:
    bank["career"].append({"a": x["a"], "clues": x["clues"]})
for x in ob["estimate"]:
    bank["estimate"].append({"q": x["q"], "a": x["a"]})
bank["spy"] = ob["spy"]
bank["charades"] = ob["prompts"]
bank["categories"] = ob["categories"]
bank["family"] = [{"q": f["q"], "answers": f["answers"]} for f in ob["family"]]
bank["letters"] = dict(bank["letters"])

counts = {k: (sum(len(v) for v in bank[k].values()) if k == "letters" else len(bank[k])) for k in bank}
with open(out, "w", encoding="utf-8") as f:
    f.write("/* بنك الأسئلة — مولّد آليًا من المحتوى الأصلي بعد التنظيف والتحقق. لا تعدّله يدويًا. */\n")
    f.write("window.BANK=")
    json.dump(bank, f, ensure_ascii=False, separators=(",", ":"))
    f.write(";\n")
print(json.dumps({"counts": counts, "stats": stats}, ensure_ascii=False))

