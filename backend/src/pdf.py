"""The report as a PDF to keep or send. Text only, in the order of the web report."""

import io
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

INK, MUTED, LINE = colors.HexColor("#2B2622"), colors.HexColor("#7A6F66"), colors.HexColor("#E6DDD3")
CLAY = colors.HexColor("#B9552F")

TITLE = ParagraphStyle("title", fontName="Times-Roman", fontSize=24, leading=29, textColor=INK)
META = ParagraphStyle("meta", fontName="Helvetica", fontSize=9.5, leading=14, textColor=MUTED)
H2 = ParagraphStyle("h2", keepWithNext=1, fontName="Helvetica-Bold", fontSize=12, leading=16, textColor=INK, spaceBefore=16, spaceAfter=6)
BODY = ParagraphStyle("body", fontName="Helvetica", fontSize=10, leading=15, textColor=INK, spaceAfter=5)
SCORE = ParagraphStyle("score", fontName="Times-Roman", fontSize=30, leading=34, textColor=CLAY)


def _t(text) -> str:
    # The built-in PDF fonts have no Devanagari, so what they cannot draw is dropped
    # rather than printed as boxes. Feedback is always written in English.
    return escape(str(text or "").encode("cp1252", "ignore").decode("cp1252"))


def _whole(score: float) -> int:
    """Halves go up, as they do on the web report: round() would print 28 for 28.5."""
    return int(score + 0.5)


def render(report: dict) -> bytes:
    buf = io.BytesIO()
    title = report.get("topic") or " at ".join(x for x in (report.get("role"), report.get("company")) if x)
    doc = SimpleDocTemplate(buf, pagesize=A4, title=f"Bodhi report: {title}", author="Bodhi",
                            leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=18 * mm)
    meta = [report.get("name"), report.get("with"), f"{report['minutes']} min" if report.get("minutes") else ""]
    out = [Paragraph(_t(title), TITLE), Spacer(1, 4), Paragraph(" &middot; ".join(_t(m) for m in meta if m), META), Spacer(1, 12)]

    if report.get("overall_score") is not None:
        out.append(Paragraph(f"{_whole(report['overall_score'])}<font size=12 color='#7A6F66'> / 100 &nbsp; {_t(report['band'])}</font>", SCORE))
        out.append(Spacer(1, 6))
    if report.get("headline"):
        out.append(Paragraph(f"<b>{_t(report['headline'])}</b>", BODY))
    out.append(Paragraph(_t(report.get("summary")), BODY))

    bars = report.get("rounds") or report.get("dimensions")
    if bars:
        out.append(Paragraph("Scores", H2))
        table = Table([[_t(b["label"]), f"{_whole(b['score'])}" if b.get("score") is not None else "-"] for b in bars],
                      colWidths=[130 * mm, 40 * mm])
        table.setStyle(TableStyle([
            ("FONT", (0, 0), (-1, -1), "Helvetica", 10), ("TEXTCOLOR", (0, 0), (-1, -1), INK), ("ALIGN", (1, 0), (1, -1), "RIGHT"),
            ("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE), ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        out.append(table)

    for heading, key in (("What worked", "strengths"), ("What to change", "improvements")):
        if report.get(key):
            out.append(Paragraph(heading, H2))
            out += [Paragraph(f"<b>{_t(p['point']).rstrip(' .')}.</b> {_t(p['detail'])}", BODY) for p in report[key]]
    if report.get("next_steps"):
        out.append(Paragraph("Practise this week", H2))
        out += [Paragraph(f"{i}. {_t(s)}", BODY) for i, s in enumerate(report["next_steps"], 1)]
    if report.get("questions"):
        out.append(Paragraph("Answer by answer", H2))
        for q in report["questions"]:
            out.append(KeepTogether([
                Paragraph(f"<b>{_t(q['topic'])}</b> <font color='#7A6F66'>{_t(q['label'])}, {_whole(q['score'])}/100</font>", BODY),
                Paragraph(_t(q["feedback"]), BODY),
                Paragraph(f"<font color='#7A6F66'>A stronger answer:</font> {_t(q['stronger_answer'])}", BODY), Spacer(1, 6),
            ]))
    if s := report.get("speaking"):
        out.append(Paragraph("How you spoke", H2))
        facts = [f"{s['wpm']} words a minute" if s.get("wpm") else "", f"{s['fillers_per_100']} filler words per 100"]
        out.append(Paragraph(_t(", ".join(f for f in facts if f) + ". " + " ".join(s.get("notes", []))), BODY))
    if report.get("attention"):
        out.append(Paragraph("Camera and screen", H2))
        out += [Paragraph(f"{_t(a['label'])}: {a['count']}", BODY) for a in report["attention"]]
    doc.build(out)
    return buf.getvalue()
