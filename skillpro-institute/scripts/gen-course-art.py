#!/usr/bin/env python3
"""Generates original, brand-coloured course illustrations (public/course-art/<slug>.svg).
No third-party artwork or logos are used; official logos are shown separately by the site."""
import os
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "course-art")
NAVY, BLUE, DEEP, PALE, WHITE, INK = "#0b2f6b", "#1674d1", "#0f5dae", "#e6f0fd", "#ffffff", "#41566f"

def r(x, y, w, h, fill=WHITE, rx=14, op=1, stroke=None):
    s = f' stroke="{stroke}" stroke-width="2"' if stroke else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" opacity="{op}"{s}/>'
def t(x, y, s, size=26, fill=NAVY, w=700, anchor="start"):
    s = s.replace("&", "&amp;")
    return f'<text x="{x}" y="{y}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}">{s}</text>'
def c(x, y, rad, fill=WHITE, op=1): return f'<circle cx="{x}" cy="{y}" r="{rad}" fill="{fill}" opacity="{op}"/>'
def ln(x1, y1, x2, y2, col=PALE, w=3): return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'
def lines(x, y, n, wid, gap=24, col=PALE, h=10):
    return "".join(r(x, y + i * gap, wid * (1 if i % 3 else 0.75), h, col, 5) for i in range(n))
def card(x, y, w, h, rx=18): return f'<g filter="url(#sh)">{r(x, y, w, h, WHITE, rx)}</g>'
def pill(x, y, w, label, fill=BLUE, col=WHITE, size=22): return r(x, y, w, 40, fill, 20) + t(x + w / 2, y + 28, label, size, col, 700, "middle")

def table(x, y, rows, cols, cw, rh, head=True):
    o = ""
    for i in range(rows):
        if i == 0 and head: o += r(x, y, cw * cols, rh, DEEP, 8)
        elif i % 2: o += r(x, y + i * rh, cw * cols, rh, "#f3f8ff", 0)
        for j in range(cols):
            o += r(x + j * cw + 14, y + i * rh + rh / 2 - 5, cw * (0.45 if (i + j) % 2 else 0.62) , 10, WHITE if (i == 0 and head) else PALE if j else "#c4d8f4", 5)
    return o

def bars(x, y, vals, bw=34, gap=16, hmax=150, col=BLUE):
    return "".join(r(x + i * (bw + gap), y + hmax - v * hmax, bw, v * hmax, col if i % 2 == 0 else DEEP, 6) for i, v in enumerate(vals))

def person(x, y, s=1, col=BLUE):
    return c(x, y, 26 * s, col) + f'<path d="M{x-44*s} {y+78*s} q{44*s} {-70*s} {88*s} 0 z" fill="{col}"/>'

def coin(x, y, rad=34): return c(x, y, rad, WHITE) + c(x, y, rad - 7, "#fff2cc") + t(x, y + rad * 0.35, "₹", rad * 1.05, DEEP, 800, "middle")

def check(x, y, col=BLUE): return c(x, y, 18, col) + f'<path d="M{x-8} {y} l6 7 l12 -14" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'

def arrow(x1, y1, x2, y2, col=WHITE):
    return ln(x1, y1, x2, y2, col, 4) + f'<path d="M{x2-12} {y2-9} L{x2} {y2} L{x2-12} {y2+9}" stroke="{col}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'

# ---------- scenes (1200 x 750 canvas content) ----------
def s_tally():
    return (card(90, 110, 640, 520) + r(90, 110, 640, 56, NAVY, 18) + t(120, 147, "Ledger · Cash Account", 24, WHITE, 700)
        + table(120, 190, 8, 4, 150, 50)
        + card(770, 140, 330, 250) + t(800, 190, "Payment Voucher", 26, NAVY) + lines(800, 220, 5, 260, 28) + pill(800, 350, 130, "Save")
        + card(770, 420, 330, 210) + t(800, 465, "Profit & Loss", 24, NAVY) + bars(805, 480, [0.5, 0.8, 0.6, 0.95, 0.7], 38, 14, 120)
        + coin(1060, 150, 40))
def s_gst():
    return (card(80, 90, 430, 570) + t(110, 145, "TAX INVOICE", 30, NAVY, 800) + pill(350, 118, 130, "GST", DEEP) + lines(110, 180, 3, 300, 26)
        + table(110, 280, 5, 3, 130, 46) + ln(110, 540, 480, 540, "#c4d8f4") + t(110, 585, "CGST + SGST", 22, INK, 600) + t(480, 585, "₹ 11,800", 28, NAVY, 800, "end")
        + "".join(card(600 + (i % 2) * 280, 100 + (i // 2) * 190, 250, 160) + t(625 + (i % 2) * 280, 160 + (i // 2) * 190, ["GSTR-1", "GSTR-3B", "ITC", "Reconcile"][i], 32, NAVY, 800) + lines(625 + (i % 2) * 280, 185 + (i // 2) * 190, 2, 190, 26) + check(800 + (i % 2) * 280, 128 + (i // 2) * 190) for i in range(4))
        + arrow(510, 380, 590, 380) + coin(620, 560, 38) + coin(700, 600, 30))
def s_income():
    return (card(90, 90, 520, 580) + r(90, 90, 520, 64, DEEP, 18) + t(120, 132, "Return of Income", 28, WHITE, 700)
        + "".join(t(120, 205 + i * 62, l, 21, INK, 600) + r(330, 180 + i * 62, 250, 34, "#f3f8ff", 6, 1, "#c4d8f4") for i, l in enumerate(["Salary", "House property", "Other sources", "Deductions", "Tax payable"]))
        + check(560, 540) + pill(120, 590, 170, "Verify & file")
        + card(660, 110, 440, 270) + t(690, 160, "Tax slabs", 26, NAVY) + bars(700, 185, [0.2, 0.4, 0.62, 0.85, 1.0], 46, 20, 150)
        + card(660, 410, 200, 240) + r(690, 440, 140, 46, PALE, 8) + "".join(r(690 + (i % 3) * 50, 505 + (i // 3) * 40, 40, 30, BLUE if i == 8 else PALE, 8) for i in range(9))
        + coin(960, 520, 56) + coin(1040, 590, 36))
def s_tds():
    return (card(80, 110, 480, 540) + t(110, 165, "TDS Challan", 32, NAVY, 800) + pill(400, 135, 130, "ITNS 281", DEEP, WHITE, 18) + lines(110, 200, 4, 400, 30)
        + table(110, 340, 5, 3, 140, 46) + r(110, 590, 220, 40, PALE, 10) + t(125, 618, "Deposit by 7th", 20, INK, 600)
        + card(620, 120, 480, 230) + t(650, 170, "Salary → TDS", 26, NAVY) + r(650, 200, 400, 54, BLUE, 12) + r(930, 200, 120, 54, NAVY, 12) + t(990, 236, "TDS", 24, WHITE, 800, "middle") + t(650, 300, "Deducted at source, deposited to Government", 18, INK, 500)
        + card(620, 380, 230, 270) + t(645, 428, "Form 16", 26, NAVY, 800) + lines(645, 455, 5, 170, 28) + check(805, 610)
        + card(880, 380, 220, 270) + t(905, 428, "Form 26Q", 26, NAVY, 800) + lines(905, 455, 5, 160, 28) + check(1060, 610)
        + r(1010, 150, 0, 0))
def s_payroll():
    return (card(80, 100, 470, 590) + t(110, 155, "PAYSLIP", 30, NAVY, 800) + t(520, 155, "Dec", 22, INK, 600, "end") + person(150, 235, 0.7, DEEP) + lines(215, 215, 2, 250, 28)
        + t(110, 330, "Earnings", 22, DEEP, 800) + lines(110, 350, 3, 360, 30) + t(110, 470, "Deductions", 22, DEEP, 800) + lines(110, 490, 3, 360, 30)
        + r(110, 600, 390, 56, NAVY, 12) + t(130, 637, "Net pay", 24, WHITE, 700) + t(480, 637, "₹ ••,•••", 26, WHITE, 800, "end")
        + card(610, 110, 490, 250) + t(640, 160, "Team", 26, NAVY) + "".join(person(680 + i * 130, 215, 0.75, [BLUE, DEEP, NAVY][i % 3]) for i in range(3))
        + pill(640, 305, 200, "Provident Fund", BLUE, WHITE, 20) + pill(860, 305, 220, "State Insurance", DEEP, WHITE, 20)
        + card(610, 390, 230, 290) + "".join(r(635 + (i % 5) * 36, 450 + (i // 5) * 40, 28, 30, BLUE if i in (8, 9) else PALE, 6) for i in range(25)) + t(635, 430, "Attendance", 22, NAVY)
        + coin(950, 520, 52) + coin(1030, 580, 40) + coin(940, 610, 32))
def s_vat():
    return (card(80, 100, 430, 560) + t(110, 155, "SALES INVOICE", 28, NAVY, 800) + lines(110, 190, 3, 320, 28) + table(110, 290, 4, 3, 130, 46)
        + r(110, 500, 370, 120, PALE, 14) + t(135, 540, "Net 1,000", 24, INK, 600) + t(135, 578, "VAT  +  tax", 24, DEEP, 700) + t(455, 600, "Gross", 26, NAVY, 800, "end")
        + card(570, 120, 530, 300) + c(760, 270, 110, PALE) + f'<ellipse cx="760" cy="270" rx="46" ry="110" fill="none" stroke="{BLUE}" stroke-width="4"/><ellipse cx="760" cy="270" rx="110" ry="40" fill="none" stroke="{BLUE}" stroke-width="4"/>'
        + ln(650, 270, 870, 270, BLUE, 4) + c(760, 270, 110, "none") + pill(930, 160, 120, "VAT %", DEEP) + pill(930, 230, 120, "Return") + pill(930, 300, 120, "Compliance", NAVY, WHITE, 18)
        + card(570, 450, 530, 200) + t(600, 500, "Input VAT vs Output VAT", 24, NAVY) + bars(610, 515, [0.6, 0.9, 0.5, 0.8, 0.7, 0.95], 40, 22, 100))
def s_office():
    def doc(x, y, hd, kind):
        o = card(x, y, 300, 400) + r(x, y, 300, 70, hd, 18) + r(x, y + 40, 300, 30, hd, 0)
        o += t(x + 24, y + 48, kind, 26, WHITE, 800)
        return o
    return (doc(70, 150, DEEP, "Document") + lines(95, 260, 8, 250, 30) + r(95, 520, 250, 18, PALE, 6)
        + doc(450, 110, BLUE, "Workbook") + table(470, 215, 6, 4, 62, 42, False) + bars(490, 480, [0.4, 0.7, 0.55, 0.9], 30, 14, 60)
        + doc(830, 150, NAVY, "Presentation") + r(855, 255, 250, 140, PALE, 12) + bars(880, 275, [0.4, 0.8, 0.6], 40, 20, 100) + lines(855, 425, 4, 250, 28))
def s_excel():
    return (card(70, 90, 700, 570) + r(70, 90, 700, 56, DEEP, 18) + r(70, 120, 700, 26, DEEP, 0) + t(100, 128, "Sales report", 24, WHITE, 700)
        + r(95, 165, 650, 36, "#f3f8ff", 8, 1, "#c4d8f4") + t(110, 191, "fx", 22, DEEP, 800) + t(165, 191, "=SUMIFS(Sales,Region,B2)", 20, INK, 600)
        + table(95, 215, 8, 6, 108, 48) + r(95 + 108 * 2, 215 + 48 * 3, 108, 48, "none", 0, 1, BLUE)
        + card(810, 110, 330, 270) + t(835, 158, "Dashboard", 24, NAVY) + bars(840, 185, [0.4, 0.65, 0.5, 0.85, 0.7], 38, 18, 140)
        + f'<polyline points="855,300 913,270 971,285 1029,235 1087,245" fill="none" stroke="{NAVY}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>'
        + card(810, 410, 330, 250) + t(835, 458, "PivotTable", 24, NAVY) + table(835, 478, 4, 3, 90, 44))
def s_code(lang):
    win = card(70, 90, 640, 560) + r(70, 90, 640, 54, NAVY, 18) + r(70, 120, 640, 24, NAVY, 0) + c(104, 117, 8, "#9cc3f5") + c(132, 117, 8, "#5b9bea") + c(160, 117, 8, "#2f80ed")
    colors = [BLUE, "#9cc3f5", DEEP, "#c4d8f4"]
    code = "".join(r(110 + [0, 30, 30, 60, 30, 0, 30, 60, 30, 0][i], 175 + i * 40, [160, 250, 190, 300, 120, 80, 280, 210, 150, 60][i], 14, colors[i % 4], 7) for i in range(10))
    gut = "".join(t(100, 190 + i * 40, str(i + 1), 15, "#9bb3d0", 600, "end") for i in range(10))
    brow = card(750, 90, 390, 230) + r(750, 90, 390, 46, PALE, 18) + r(750, 120, 390, 16, PALE, 0) + r(780, 100, 220, 26, WHITE, 13) + r(780, 165, 330, 60, BLUE, 10) + lines(780, 245, 3, 300, 22)
    db = card(750, 350, 390, 300)
    if lang == "py":
        arch = (t(780, 395, "Frontend → Backend → Database", 20, NAVY, 700) + r(780, 425, 100, 60, PALE, 10) + t(830, 462, "UI", 22, DEEP, 800, "middle") + arrow(885, 455, 930, 455, BLUE) + r(935, 425, 100, 60, DEEP, 10) + t(985, 462, "API", 22, WHITE, 800, "middle") + arrow(985, 490, 985, 530, BLUE)
              + f'<ellipse cx="985" cy="560" rx="55" ry="18" fill="{BLUE}"/><rect x="930" y="560" width="110" height="46" fill="{BLUE}"/><ellipse cx="985" cy="606" rx="55" ry="18" fill="{DEEP}"/>' + t(985, 590, "SQL", 20, WHITE, 800, "middle"))
        head = pill(110, 560, 190, "Python project", DEEP)
    else:
        arch = (t(780, 395, "Layers of an application", 20, NAVY, 700) + "".join(r(780 + i * 12, 420 + i * 58, 330 - i * 24, 46, [PALE, BLUE, DEEP, NAVY][i], 10) + t(945, 450 + i * 58, ["Presentation", "Services", "Business logic", "Database"][i], 20, WHITE if i else DEEP, 700, "middle") for i in range(4)))
        head = pill(110, 560, 190, "Java project", DEEP)
    return win + gut + code + head + brow + db + arch
def s_english():
    return (card(70, 100, 560, 250) + t(100, 160, "Hello! How are you?", 34, NAVY, 700) + t(100, 215, "Nice to meet you.", 28, INK, 500) + pill(100, 255, 200, "Beginner", PALE, DEEP) + pill(320, 255, 220, "Advanced", BLUE)
        + arrow(300, 275, 318, 275, DEEP)
        + f'<path d="M700 130 h330 a24 24 0 0 1 24 24 v110 a24 24 0 0 1 -24 24 h-250 l-50 44 v-44 h-30 a24 24 0 0 1 -24 -24 v-110 a24 24 0 0 1 24 -24z" fill="{WHITE}" opacity="0.95"/>'
        + t(740, 190, "I would like to", 30, NAVY, 700) + t(740, 240, "introduce myself.", 30, NAVY, 700)
        + card(70, 390, 560, 270) + "".join(person(150 + i * 130, 470, 0.9, [BLUE, DEEP, NAVY, "#5b9bea"][i]) for i in range(4)) + t(100, 625, "Group discussion & presentation practice", 22, INK, 600)
        + card(700, 340, 200, 320) + r(770, 370, 60, 120, BLUE, 30) + f'<path d="M740 470 a60 60 0 0 0 120 0" fill="none" stroke="{DEEP}" stroke-width="8" stroke-linecap="round"/>' + ln(800, 530, 800, 590, DEEP, 8) + ln(765, 595, 835, 595, DEEP, 8)
        + card(930, 340, 200, 320) + t(1030, 395, "Interview", 24, NAVY, 800, "middle") + lines(955, 420, 6, 150, 32) + check(1030, 620))

SCENES = {"tally-prime": s_tally, "gst": s_gst, "income-tax": s_income, "tds": s_tds, "payroll": s_payroll, "vat": s_vat,
          "microsoft-office": s_office, "advanced-excel-fastrack": s_excel, "python-full-stack-development": lambda: s_code("py"),
          "java-full-stack-development": lambda: s_code("java"), "spoken-english": s_english}
BG0 = {  # slight hue shifts keep each course distinct while staying in the blue/navy palette
    "tally-prime": (NAVY, DEEP), "gst": (DEEP, BLUE), "income-tax": (NAVY, BLUE), "tds": ("#082550", DEEP), "payroll": (DEEP, NAVY), "vat": (NAVY, "#2a6fc9"),
    "microsoft-office": (NAVY, BLUE), "advanced-excel-fastrack": ("#0a3a7a", DEEP), "python-full-stack-development": (NAVY, DEEP),
    "java-full-stack-development": ("#082550", BLUE), "spoken-english": (DEEP, "#5b9bea")}
GOLDS = ["#FFF2CC", "#FFE9A8", "#FFE08A", "#FFD666", "#F9C93C", "#F5B313"]
BG = {k: (GOLDS[(i * 2) % 6], GOLDS[(i * 2 + 3) % 6] if (i * 2 + 3) % 6 > (i * 2) % 6 else GOLDS[5]) for i, k in enumerate(BG0)}
BG = {k: (v[0], "#F5B313") if v[0] == "#F5B313" else v for k, v in BG.items()}
COMBOS = {"tally-gst": ["tally-prime", "gst"], "tally-gst-income-tax": ["tally-prime", "gst", "income-tax"],
          "tally-gst-income-tax-tds": ["tally-prime", "gst", "income-tax", "tds"],
          "corporate-accounting-masterclass": ["tally-prime", "gst", "income-tax", "tds", "payroll"],
          "executive-office-automation": ["microsoft-office", "advanced-excel-fastrack"]}

def wrap(body, a, b, uid):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750" width="1200" height="750">'
        f'<defs><linearGradient id="g{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
        '<filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#06142a" flood-opacity="0.28"/></filter></defs>'
        f'<rect width="1200" height="750" fill="url(#g{uid})"/>'
        '<circle cx="1080" cy="40" r="260" fill="#fff" opacity="0.35"/><circle cx="60" cy="740" r="220" fill="#fff" opacity="0.3"/>'
        f'{body}</svg>')

os.makedirs(OUT, exist_ok=True)
for slug, fn in SCENES.items():
    a, b = BG[slug]
    open(os.path.join(OUT, slug + ".svg"), "w").write(wrap(fn(), a, b, "x"))
for slug, parts in COMBOS.items():
    n = len(parts); cols = 2 if n <= 4 else 3
    rows = (n + cols - 1) // cols; tw, th = (1100 // cols) - 20, (650 // rows) - 20
    sc = max(tw / 1200, th / 750); body = ""
    for i, p in enumerate(parts):
        a, b = BG[p]; cx = 50 + (i % cols) * (tw + 20); cy = 50 + (i // cols) * (th + 20)
        body += (f'<g transform="translate({cx} {cy})"><clipPath id="c{i}"><rect width="{tw}" height="{th}" rx="22"/></clipPath><g clip-path="url(#c{i})">'
                 f'<rect width="{tw}" height="{th}" fill="{a}"/><rect width="{tw}" height="{th}" fill="#F5B313" opacity="0.35"/><g transform="translate({(tw-1200*sc)/2} {(th-750*sc)/2}) scale({sc})">{SCENES[p]()}</g></g></g>')
    open(os.path.join(OUT, slug + ".svg"), "w").write(wrap(body, "#FFF2CC", "#F5B313", "m"))
print("wrote", len(SCENES) + len(COMBOS), "images")
