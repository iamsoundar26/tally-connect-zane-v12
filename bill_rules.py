"""Turns the text of a bill into the fields of a purchase voucher. Plain rules, no AI service, nothing is sent out.
Every field carries its place on the bill, and "check" when the rules are not sure. A field that is not found stays empty."""
import base64, json, re, subprocess, tempfile, threading
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
READER = HERE / "read"
ONE = threading.Lock()  # one bill at a time, this is a small computer
STATES = {"01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur", "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat", "26": "Dadra and Nagar Haveli and Daman and Diu", "27": "Maharashtra", "29": "Karnataka", "30": "Goa", "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry", "35": "Andaman and Nicobar Islands", "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh"}


class CannotRead(Exception):
    pass


def ready():
    return READER.exists()


def read(data):
    """bytes of a PDF, JPG or PNG -> pages (pictures) and fields"""
    with tempfile.TemporaryDirectory() as d:  # removed as soon as the bill is read
        f = Path(d) / "bill"
        f.write_bytes(data)
        with ONE:
            try:
                r = subprocess.run([str(READER), str(f), d], capture_output=True, timeout=150)
            except subprocess.TimeoutExpired:
                raise CannotRead("reader")
        if r.returncode:
            raise CannotRead((r.stderr.decode(errors="replace").strip().splitlines() or ["reader"])[-1])
        o = json.loads(r.stdout)
        pages = [{"w": p["w"], "h": p["h"], "img": "data:image/jpeg;base64," + base64.b64encode((Path(d) / p["file"]).read_bytes()).decode()} for p in o["pages"]]
    return {"pages": pages, "total_pages": o["total"], **fields(o)}


def warm():
    """macOS loads its text model on first use, which can take a minute. Do that before anyone waits for it."""
    try:
        read(base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="))
    except (CannotRead, OSError):
        pass


# ---------- small helpers ----------
MONEY = re.compile(r"(-|\()?\s*(?:₹|Rs\.?|INR|USD|\$|€|£|·)?\s*(-)?\s*(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\)?")
MONTHS = {m: i + 1 for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split())}


def money(t):
    """the last amount in a piece of text that is only an amount (with or without a currency sign)"""
    t = re.sub(r"\(.*?%.*?\)|\d+(?:\.\d+)?\s*%", " ", t)
    if re.sub(r"(INR|Rs\.?|USD|[\d.,\s₹$€£·()*/=-])", "", t, flags=re.I):
        return None
    m = list(MONEY.finditer(t))
    if not m:
        return None
    v = float(m[-1].group(3).replace(",", ""))
    return -v if m[-1].group(1) or m[-1].group(2) else v


def to_date(t):
    def ok(y, m, d):
        y = y + 2000 if y < 100 else y
        try:
            return date(y, m, d).isoformat() if 2000 <= y <= 2099 else None
        except ValueError:
            return None
    m = re.search(r"\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b", t)
    if m:
        return ok(*map(int, m.groups()))
    m = re.search(r"\b(\d{1,2})(?:st|nd|rd|th)?[\s\-/.,]*([A-Za-z]{3,9})[\s\-/.,']*(\d{4}|\d{2})\b", t)
    if m and m.group(2)[:3].lower() in MONTHS:
        return ok(int(m.group(3)), MONTHS[m.group(2)[:3].lower()], int(m.group(1)))
    m = re.search(r"\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b", t)
    if m and m.group(1)[:3].lower() in MONTHS:
        return ok(int(m.group(3)), MONTHS[m.group(1)[:3].lower()], int(m.group(2)))
    m = re.search(r"\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b", t)  # India writes the day first
    return ok(int(m.group(3)), int(m.group(2)), int(m.group(1))) if m else None


def check_digit(g):
    """the 15th character of a GSTIN is worked out from the other 14"""
    A = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    s = 0
    for i, c in enumerate(g[:14]):
        p = A.index(c) * (2 if i % 2 else 1)
        s += p // 36 + p % 36
    return A[(36 - s % 36) % 36]


def gstin(t):
    """GSTIN with the usual misreadings put right by position: 2 digits, 5 letters, 4 digits, letter, any, Z, any"""
    for m in re.finditer(r"(?=(\d[0-9A-Z|]{14})(?![0-9A-Z]))", re.sub(r"[\s:]", " ", t.upper())):
        if m.start() and t.upper()[m.start() - 1].isalnum():
            continue
        g, out = m.group(1).replace("|", "I"), ""
        for c, k in zip(g, "DDAAAAADDDDAXZX"):
            out += {"O": "0", "I": "1", "S": "5", "B": "8", "Z": "2", "G": "6"}.get(c, c) if k == "D" else {"0": "O", "1": "I", "5": "S", "8": "B", "6": "G"}.get(c, c) if k == "A" else "Z" if k == "Z" and c == "2" else c
        if re.fullmatch(r"\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]", out) and out[:2] in STATES:
            return out
    return None


# ---------- the bill ----------
def fields(o):
    L = []
    for n, p in enumerate(o["pages"]):
        for l in p["lines"]:
            L.append({**l, "p": n, "m": l["y"] + l["h"] / 2, "r": l["x"] + l["w"]})
    L.sort(key=lambda l: (l["p"], l["m"], l["x"]))
    printed = {m.group(3).replace(",", "") for m in MONEY.finditer(o.get("text") or "")}

    def amount(l):
        v = money(l["t"])
        if v is None or not printed:
            return v
        s = re.sub(r"[^\d.]", "", l["t"])
        if s not in printed and s[1:] in printed and len(s) > 4:  # the rupee sign was read as a digit
            return float(s[1:])
        return v

    def same_row(a, b):
        return a["p"] == b["p"] and abs(a["m"] - b["m"]) < max(min(a["h"], b["h"]) * .75, .006)

    def right_of(l):
        return sorted((k for k in L if k is not l and same_row(k, l) and k["x"] >= l["r"] - .01), key=lambda k: k["x"])

    def below(l, n=3):
        return [k for k in L if k["p"] == l["p"] and 0 < k["m"] - l["m"] < max(l["h"], .012) * (n + .8) and k["x"] < l["r"] + .02 and k["r"] > l["x"] - .02 and abs(k["x"] - l["x"]) < .12]

    def fld(v, l=None, sure=True, why=""):
        f = {"v": v, "s": "ok" if sure and (l is None or l["c"] >= .5) else "check"}
        if l:
            f["b"] = [l["p"], round(l["x"], 4), round(l["y"], 4), round(l["w"], 4), round(l["h"], 4)]
        if why:
            f["why"] = why
        return f

    def labelled(rx, take, skip=None):
        """value after a label: on the same line, to its right, or just under it"""
        for l in L:
            m = re.search(rx, l["t"], re.I)
            if not m or (skip and re.search(skip, l["t"], re.I)):
                continue
            rest = l["t"][m.end():].strip(" :.#-")
            for text, at in [(rest, l)] + [(k["t"], k) for k in right_of(l)[:1]] + [(k["t"], k) for k in below(l, 1)[:1]]:
                v = take(text) if text else None
                if v:
                    return fld(v, at)
        return None

    def row_amount(l):
        own = re.search(r"(?:₹|Rs\.?|INR|\$|·|\s)\s*(-?\d[\d,]*\.\d{2})\s*$", l["t"])
        c = [(amount(k), k) for k in right_of(l)]
        c = [x for x in c if x[0] is not None]
        if c:
            return c[-1]
        return (float(own.group(1).replace(",", "")), l) if own else (None, None)

    def code(t):
        m = re.match(r"([A-Za-z0-9][\w/.\-]*(?:\s?[/-]\s?[\w/.\-]+)*)", t)
        return m.group(1).rstrip(".-/") if m and re.search(r"\d", m.group(1)) and not to_date(m.group(1)) else None

    f = {}
    f["no"] = labelled(r"\b(?:tax\s+)?(?:invoice|bill|inv|voucher)\s*(?:no|number|num|#|id)\b\.?", code, r"reference|e-?way") or labelled(r"^(?:invoice|bill)\s*[:#]", code)
    f["date"] = labelled(r"\b(?:invoice|bill|inv|issue)\s*date\b|\bdate of issue\b|\bdated\b|^date\b", to_date, r"\bdue\b")
    f["due"] = labelled(r"\bdue\s*(?:date|on|by)\b|\bdate due\b|\bpayment due\b", to_date)
    if not f["date"]:
        k = next((k for k in L if to_date(k["t"]) and not re.search("due", k["t"], re.I)), None)
        f["date"] = fld(to_date(k["t"]), k, False, "No date label, so I used the first date on the bill.") if k else None

    # who sells, who buys
    top = next((l["m"] for l in L if re.search(r"\b(description|particulars|item)\b", l["t"], re.I) and l["m"] > .1), .5)
    buyer = next((l for l in L if l["p"] == 0 and re.match(r"(bill(ed)?\s*to|buyer|customer|invoice to|to\s*:?$|ship(ped)?\s*to|consignee|details of receiver)", l["t"].strip(), re.I)), None)
    seller = next((l for l in L if l["p"] == 0 and re.match(r"(from\b|supplier|seller|sold by|vendor|billed? by|details of supplier)", l["t"].strip(), re.I)), None)
    TITLE = r"^(tax\s*)?invoice\b|^bill\b|^original|^duplicate|^cash|^credit|^retail|^proforma|sample\s*[/,]|not valid|^(amount|qty|quantity|rate|hsn|description|particulars|total)\b|^gst|^date|^due|^page|^phone|^tel|^mob|^e-?mail|@|www\.|^pan\b|^cin\b|^state|^no\b|^to:?$|^bill to|^logo?$|^go$|irn|^ack"
    good = lambda t: len(re.sub(r"[^A-Za-z]", "", t)) >= 4 and not re.search(TITLE, t.strip(), re.I) and not re.match(r"\d", t.strip())
    name, sure, why = None, True, ""

    def after(l):
        m = re.match(r"[^:]{3,30}:\s*(.{4,})$", l["t"])
        if m and good(m.group(1)):
            return m.group(1), l
        k = next((k for k in below(l, 2) if good(k["t"])), None)
        return (k["t"], k) if k else None
    if seller:
        name = after(seller)
    if not name and buyer:  # a name on the same row as "Bill to", on the other side
        k = next((k for k in L if same_row(k, buyer) and k["r"] < buyer["x"] and good(k["t"])), None)
        name = (k["t"], k) if k else None
    if not name:
        head = [k for k in L if k["p"] == 0 and k["m"] < min(top - .02, .35) and good(k["t"]) and not (buyer and k["m"] >= buyer["m"] - .005 and abs(k["x"] - buyer["x"]) < .15)]
        co = [k for k in head if re.search(r"\b(pvt|private|ltd|limited|llp|llc|inc|enterprises?|traders?|agenc(y|ies)|stores?|mart|industries|services|solutions|systems|associates|& co)\b", k["t"], re.I)]
        g = next((l for l in L if l["p"] == 0 and gstin(l["t"]) and not (buyer and l["m"] > buyer["m"])), None)
        own = [k for k in head if g and k["m"] < g["m"] and abs(k["x"] - g["x"]) < .06]  # the heading above the seller's GSTIN
        if own and not co:
            co = [max(own, key=lambda k: k["h"])]
        k = co[0] if co else max(head, key=lambda k: k["h"]) if head else None
        if k:
            name, sure, why = (k["t"], k), bool(co), "" if co else "I took this from the heading. Please check it."
    f["vendor"] = fld(re.sub(r"[\s,.:]+$", "", re.sub(r"^(for|m/s\.?)\s+", "", name[0], flags=re.I)), name[1], sure, why) if name else None
    b = after(buyer) if buyer else None
    f["buyer"] = fld(b[0], b[1]) if b else None

    ids = [(gstin(l["t"]), l) for l in L]
    ids = [(g, l) for g, l in ids if g]
    mine = None
    if buyer:
        near = [(l["m"] - buyer["m"] + abs(l["x"] - buyer["x"]) * 2, i) for i, (g, l) in enumerate(ids) if l["p"] == 0 and l["m"] > buyer["m"] - .01 and abs(l["x"] - buyer["x"]) < .2]
        mine = min(near)[1] if near and (len(ids) > 1 or not name or min(near)[0] < .15) else None
    elif len({g for g, _ in ids}) > 1:
        mine = next(i for i, (g, _) in enumerate(ids) if g != ids[0][0])
    theirs = next((x for i, x in enumerate(ids) if i != mine and (mine is None or x[0] != ids[mine][0])), None)
    idf = lambda x: fld(x[0], x[1], check_digit(x[0]) == x[0][14], "" if check_digit(x[0]) == x[0][14] else "The last character does not fit this GSTIN. Compare it with the bill.")
    f["gstin"] = idf(theirs) if theirs else None
    f["buyerGstin"] = idf(ids[mine]) if mine is not None else None

    def state(t):
        s = next((v for v in STATES.values() if v.lower() in t.lower() or (len(t) > 4 and v.lower().startswith(t.strip().lower()))), None)
        return s or STATES.get((re.search(r"\b(\d{2})\b", t) or [0, ""])[1])
    f["pos"] = labelled(r"\bplace of (?:supply|delivery)\b", state)

    # amounts
    def find(rx, skip, last=False):
        got = [(v, at) for l in L if re.search(rx, l["t"], re.I) and not re.search(skip, l["t"], re.I) for v, at in [row_amount(l)] if v is not None]
        return (got[-1] if last else got[0]) if got else (None, None)
    total = None
    for rx in (r"grand\s*total|invoice\s*total|bill\s*total|total\s*(?:invoice|bill)\s*(?:value|amount)", r"total\s*amount(?!\s*(?:before|of tax))|total\s*payable|net\s*(?:payable|amount)|amount\s*payable", r"^\s*total\s*(?:\(.*\))?\s*(?:₹|rs\.?|inr|:|·|\$|\d|$)", r"(?:total|amount|balance)\s*due"):
        v, at = find(rx, r"sub\s*-?total|taxable|before|excluding|words|total tax|tax total|qty|quantity", True)
        if v:
            total = fld(v, at)
            break
    sub, sub_at = find(r"^\s*sub\s*-?\s*total|total before tax|basic (?:amount|value)", r"words")
    tv, tv_at = find(r"taxable\s*(?:value|amount)|total excluding tax|amount before tax|total before tax", r"words|^description")
    tax_rows = []
    for l in L:
        m = re.match(r"\s*(?:add\s*:?\s*|input\s*|output\s*)?(C\s?GST|S\s?GST|UTGST|I\s?GST|CESS|GST|SALES TAX|VAT|TAX)\b(?!\s*(?:no|reg|invoice|in\b|calc|note|return|filing|advis|consult|audit|%))", l["t"], re.I)
        if not m or re.search(r"total|words", l["t"], re.I):
            continue
        v, at = row_amount(l)
        if not v:
            continue
        rate = re.search(r"(\d{1,2}(?:\.\d{1,2})?)\s*%", l["t"] + " " + " ".join(k["t"] for k in right_of(l)))
        tax_rows.append({"k": re.sub(r"\s", "", m.group(1).upper()).replace("SALESTAX", "Tax").replace("TAX", "Tax").replace("Taxx", "Tax"), "rate": float(rate.group(1)) if rate else None, **fld(v, at)})
    if any(t["k"] in ("CGST", "SGST", "UTGST", "IGST") for t in tax_rows):  # the split is what gets posted, not its sum
        tax_rows = [t for t in tax_rows if t["k"] not in ("GST", "Tax")]
    ro, ro_at = find(r"round(?:ed|ing)?\s*-?\s*off|rounding", r"words")
    base, base_at = (tv, tv_at) if tv else (sub, sub_at)
    tax = round(sum(t["v"] for t in tax_rows), 2)
    f["total"], f["roundoff"] = total, fld(ro, ro_at) if ro else None
    f["taxable"] = fld(base, base_at) if base else None
    if total and not base:
        f["taxable"] = fld(round(total["v"] - tax - (ro or 0), 2), None, False, "Not printed on the bill. I worked it out from the total.")
    elif base and not total:
        f["total"] = fld(round(base + tax + (ro or 0), 2), None, False, "I did not find the total, so I added it up.")
    elif total and base and not tax_rows and total["v"] - base - (ro or 0) > .01:
        tax_rows = [{"k": "GST", "rate": None, **fld(round(total["v"] - base - (ro or 0), 2), None, False, "I did not find the tax line. This is the total minus the taxable value.")}]
    for t in tax_rows:  # the rate, when it is not printed beside the tax
        if t["rate"] is None and f["taxable"] and f["taxable"]["v"]:
            r = t["v"] / f["taxable"]["v"] * 100
            t["rate"] = next((s for s in (.25, 1.5, 2.5, 3, 5, 6, 9, 12, 14, 18, 20, 28, 40) if abs(s - r) < .03), None)
    if not (f["total"] or f["no"] or f["gstin"]):
        f = dict.fromkeys(f)  # nothing here looks like a bill, so do not guess
    return {"fields": f, "taxes": tax_rows, "items": items(L, same_row, amount, f["taxable"] and f["taxable"]["v"], sub, fld),
            "currency": "INR" if re.search(r"₹|\bINR\b|\bRs\b|GST", " ".join(l["t"] for l in L)) else "USD" if any("$" in l["t"] for l in L) else "INR"}


def items(L, same_row, amount, taxable, sub, fld):
    """the item table, only kept when its amounts add up to the bill"""
    for h in L:
        if not re.search(r"\b(desc\w*|particulars|item|service|product|goods)\b", h["t"], re.I):
            continue
        head = [k for k in L if k["p"] == h["p"] and abs(k["m"] - h["m"]) < .018]
        col = [k for k in head if re.search(r"\b(amount|total|value)\b", k["t"], re.I)]
        if not col:
            continue
        col = max(col, key=lambda k: k["x"])
        hsn = next((k for k in head if re.search("hsn|sac", k["t"], re.I)), None)
        out = []
        for k in L:
            if k["p"] != h["p"] or k["m"] <= h["m"] + .012:
                continue
            if re.match(r"\s*(sub\s*-?total|total|taxable|c\s?gst|s\s?gst|i\s?gst|discount|round|amount in)", k["t"], re.I):
                break
            v = amount(k)
            if v is None or k["r"] < col["x"] - .02 or k["x"] < h["x"] + .1:
                continue
            row = [d for d in L if same_row(d, k) or (d["p"] == k["p"] and abs(d["m"] - k["m"]) < .009)]
            d = next((d for d in sorted(row, key=lambda d: d["x"]) if d["x"] < h["x"] + .12 and re.search("[A-Za-z]{3}", d["t"])), None)
            if d:
                c = next((x["t"] for x in row if hsn and x["x"] < hsn["r"] and x["r"] > hsn["x"] and re.fullmatch(r"\d{4,8}", x["t"])), "")
                out.append({"d": re.sub(r"^\d{1,2}[.)]?\s+(?=[A-Za-z])", "", d["t"]), "hsn": c, **fld(v, k)})
        got = round(sum(x["v"] for x in out), 2)
        if out and taxable and abs(got - taxable) < 1:
            return out
        if out and sub and taxable and abs(got - sub) < 1 and taxable < sub:
            return out + [{"d": "Discount on the bill", "hsn": "", **fld(round(taxable - got, 2))}]
    return []
