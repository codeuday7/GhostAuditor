"""
engines/pdf_report.py
Generates a downloadable PDF security report from a ScanResult object.
"""
import io
from datetime import datetime

from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether
)
from reportlab.platypus import PageBreak
from reportlab.graphics.shapes import Drawing, String, Wedge, Circle

from models import ScanResult

# ── Colour palette ────────────────────────────────────────────────────────────
DARK_BG      = colors.HexColor("#060813")
PANEL_BG     = colors.HexColor("#0a0b12")
ACCENT_INDIGO= colors.HexColor("#4F46E5") 
ACCENT_CYAN  = colors.HexColor("#38BDF8") 
DANGER_RED   = colors.HexColor("#EF4444")
WARN_ORANGE  = colors.HexColor("#F97316")
WARN_YELLOW  = colors.HexColor("#EAB308")
SUCCESS_GRN  = colors.HexColor("#22C55E")
MUTED_GREY   = colors.HexColor("#9CA3AF")
LIGHT_GREY   = colors.HexColor("#D1D5DB")
WHITE        = colors.white
BLACK        = colors.HexColor("#060813")
PANEL_BORDER = colors.HexColor("#1e223b")

def _risk_colour(score: float) -> colors.Color:
    if score >= 75:
        return DANGER_RED
    if score >= 50:
        return WARN_ORANGE
    if score >= 25:
        return WARN_YELLOW
    return SUCCESS_GRN

def _severity_colour(sev: str) -> colors.Color:
    mapping = {
        "critical": DANGER_RED,
        "high":     WARN_ORANGE,
        "medium":   WARN_YELLOW,
        "low":      SUCCESS_GRN,
        "info":     ACCENT_CYAN,
    }
    return mapping.get(sev.lower(), MUTED_GREY)


# ── Style helpers ─────────────────────────────────────────────────────────────
def _build_styles():
    base = getSampleStyleSheet()

    styles = {
        "title": ParagraphStyle(
            "GATitle",
            fontName="Helvetica-Bold",
            fontSize=28,
            textColor=WHITE,
            alignment=TA_LEFT,
            spaceAfter=8,
        ),
        "subtitle": ParagraphStyle(
            "GASubtitle",
            fontName="Helvetica-Bold",
            fontSize=13,
            textColor=ACCENT_INDIGO,
            spaceAfter=16,
            textTransform='uppercase'
        ),
        "section": ParagraphStyle(
            "GASection",
            fontName="Helvetica-Bold",
            fontSize=16,
            textColor=WHITE,
            spaceBefore=18,
            spaceAfter=10,
        ),
        "body": ParagraphStyle(
            "GABody",
            fontName="Helvetica",
            fontSize=10,
            textColor=LIGHT_GREY,
            leading=18,
        ),
        "small": ParagraphStyle(
            "GASmall",
            fontName="Helvetica",
            fontSize=8,
            textColor=MUTED_GREY,
            leading=14,
        ),
        "mono": ParagraphStyle(
            "GAMono",
            fontName="Courier",
            fontSize=9,
            textColor=LIGHT_GREY,
            leading=14,
        ),
        "label": ParagraphStyle(
            "GALabel",
            fontName="Helvetica-Bold",
            fontSize=11,
            textColor=MUTED_GREY,
        ),
        "finding_value": ParagraphStyle(
            "GAFindingValue",
            fontName="Courier",
            fontSize=9,
            textColor=ACCENT_CYAN,
            leading=14,
            wordWrap="CJK",
        ),
        "report_body": ParagraphStyle(
            "GAReportBody",
            fontName="Helvetica",
            fontSize=10,
            textColor=LIGHT_GREY,
            leading=18,
            spaceAfter=10,
        ),
    }
    return styles


def _divider(colour=PANEL_BORDER, thickness=1.0):
    return HRFlowable(width="100%", thickness=thickness, color=colour, spaceAfter=8, spaceBefore=4)


# ── Page template (background) ────────────────────────────────────────────────
def _on_page(canvas, doc):
    """Draw a dark background on every page."""
    w, h = A4
    canvas.saveState()
    canvas.setFillColor(DARK_BG)
    canvas.rect(0, 0, w, h, fill=1, stroke=0)

    # Header bar
    canvas.setFillColor(PANEL_BG)
    canvas.setStrokeColor(PANEL_BORDER)
    canvas.setLineWidth(1)
    canvas.rect(0, h - 1.2 * cm, w, 1.2 * cm, fill=1, stroke=1)

    # Header text
    canvas.setFont("Helvetica-Bold", 10)
    canvas.setFillColor(WHITE)
    canvas.drawString(1.5 * cm, h - 0.75 * cm, "GhostAuditor Premium Report")
    canvas.setFont("Helvetica", 9)
    canvas.setFillColor(ACCENT_INDIGO)
    canvas.drawRightString(w - 1.5 * cm, h - 0.75 * cm, f"Page {doc.page}")

    # Footer bar
    canvas.setFillColor(PANEL_BG)
    canvas.rect(0, 0, w, 1.0 * cm, fill=1, stroke=1)
    canvas.setFont("Helvetica-Bold", 8)
    canvas.setFillColor(MUTED_GREY)
    ts = datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")
    canvas.drawString(1.5 * cm, 0.35 * cm, f"Generated: {ts}  |  STRICTLY CONFIDENTIAL")
    canvas.restoreState()


def _draw_gauge(score: float, rc: colors.Color):
    """Draws a semi-circular gauge for the risk score using Wedge and Circle primitives."""
    # Wedge uses (centerx, centery, radius, startangle, endangle)
    # Start angle 0 is 3 o'clock. We want a semicircle from 0 to 180 degrees.
    d = Drawing(120, 65)
    
    # Background wedge (gray)
    # Renders the full 180 degree base
    d.add(Wedge(60, 5, 55, 0, 180, fillColor=PANEL_BORDER, strokeColor=None))
    
    # Foreground wedge (colored by risk)
    # Score 0 = mostly right (0 to some small number)
    # Score 100 = full (0 to 180)
    # 0 is strictly on the right side if we start at 0, or if we want gauge left-to-right (0 on left, 100 on right)
    # Then starting angle is 180, going "backwards" by lowering start angle.
    extent = max(1, (score / 100.0) * 180)
    # To draw from left (180) towards right (0): 
    # endAngle is 180, startAngle is 180 - extent.
    d.add(Wedge(60, 5, 55, 180 - extent, 180, fillColor=rc, strokeColor=None))
    
    # Inner cutout to hollow it out
    d.add(Circle(60, 5, 43, fillColor=PANEL_BG, strokeColor=None))
    
    # Score Text in the center
    d.add(String(60, 20, f"{int(score)}", textAnchor="middle", fontSize=26, fontName="Helvetica-Bold", fillColor=WHITE))
    d.add(String(60, 8, "SCORE", textAnchor="middle", fontSize=8, fontName="Helvetica-Bold", fillColor=MUTED_GREY))
    
    return d

# ── Section builders ──────────────────────────────────────────────────────────
def _overview_table(scan: ScanResult, styles):
    score = scan.risk_score
    rc = _risk_colour(score)
    label = scan.summary.get("risk_label", "Unknown").upper()
    verified = scan.summary.get("verified", False)

    gauge = _draw_gauge(score, rc)

    data = [
        [Paragraph("TARGET DOMAIN", styles["label"]), Paragraph(scan.domain, styles["mono"]), ""],
        [Paragraph("SCAN IDENTIFIER", styles["label"]), Paragraph(scan.scan_id, styles["mono"]), ""],
        [Paragraph("TIMESTAMP", styles["label"]), Paragraph(scan.created_at.strftime("%Y-%m-%d %H:%M UTC"), styles["body"]), gauge],
        [Paragraph("CYBER HEALTH SCORE", styles["label"]), Paragraph(f"<font color='#{rc.hexval()[2:]}'><b>{score:.1f} / 100 — {label} RISK</b></font>", styles["body"]), ""],
        [Paragraph("TREND / SHIFT", styles["label"]), Paragraph(scan.risk_trend.title(), styles["body"]), ""],
        [Paragraph("VERIFICATION STATE", styles["label"]), Paragraph(
            "✔ VERIFIED (DEMO MODE)" if scan.summary.get("demo_mode") else
            ("✔ CRYPTOGRAPHICALLY VERIFIED" if verified else "✘ UNVERIFIED DOMAIN"),
            styles["body"]), ""],
    ]

    t = Table(data, colWidths=[4.5 * cm, 8.5 * cm, 4 * cm])
    t.setStyle(TableStyle([
        ("BACKGROUND",  (0, 0), (-1, -1), PANEL_BG),
        ("TEXTCOLOR",   (0, 0), (-1, -1), WHITE),
        ("FONTNAME",    (0, 0), (0, -1),  "Helvetica-Bold"),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING",(0, 0), (-1, -1), 12),
        ("TOPPADDING",  (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING",(0,0), (-1, -1), 10),
        ("GRID",        (0, 0), (-1, -1), 1, PANEL_BORDER),
        ("SPAN",        (2, 0), (2, 5)), # span the gauge across rows
        ("VALIGN",      (2, 0), (2, 5), "MIDDLE"),
        ("ALIGN",       (2, 0), (2, 5), "CENTER"),
        ("ROUNDEDCORNERS", [8]),
    ]))
    return t


def _insights_table(scan: ScanResult, styles):
    ins = scan.insights
    if not ins:
        return Paragraph("No insight data available.", styles["small"])

    data = [
        ["Total Asset Findings", str(ins.total_findings)],
        ["Critical Vulnerabilities", str(ins.critical_count)],
        ["High Risk Threats", str(ins.high_count)],
        ["Medium Risk Vectors", str(ins.medium_count)],
        ["Low Priority Items", str(ins.low_count)],
        ["Primary Extracted Risk", ins.top_risk],
        ["Target Attack Surface", str(ins.attack_surface_size)],
    ]

    header = [Paragraph(c, styles["label"]) for c in ["METRIC", "VALUE"]]
    rows = [[Paragraph(str(r[0]), styles["body"]), Paragraph(str(r[1]), styles["body"])] for r in data]

    t = Table([header] + rows, colWidths=[6 * cm, 11 * cm])
    t.setStyle(TableStyle([
        ("BACKGROUND",   (0, 0), (-1, 0),  ACCENT_INDIGO),
        ("TEXTCOLOR",    (0, 0), (-1, 0),  WHITE),
        ("FONTNAME",     (0, 0), (-1, 0),  "Helvetica-Bold"),
        ("ROWBACKGROUNDS",(0, 1), (-1, -1), [PANEL_BG, DARK_BG]),
        ("TEXTCOLOR",    (0, 1), (-1, -1), LIGHT_GREY),
        ("LEFTPADDING",  (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING",   (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING",(0, 0), (-1, -1), 10),
        ("GRID",         (0, 0), (-1, -1), 1, PANEL_BORDER),
    ]))
    return t


def _findings_table(scan: ScanResult, styles):
    header = [Paragraph(c, styles["label"]) for c in ["TYPE", "FINDING VALUE", "CONF."]]
    rows = []
    
    # 1. Group dns_ records together
    grouped_findings = {}
    other_findings = []
    
    for f in scan.findings:
        if f.type.startswith("dns_"):
            if f.type not in grouped_findings:
                grouped_findings[f.type] = []
            grouped_findings[f.type].append(f)
        else:
            other_findings.append(f)

    # Output grouped DNS records — clean label (strip "dns_" prefix)
    for d_type, findings in grouped_findings.items():
        if len(findings) > 0:
            # Use raw value (masked_value already == value for verified scans)
            vals = [f.context.get("masked_value", f.value) for f in findings]
            conf = findings[0].context.get("confidence_label", f"{findings[0].confidence:.0%}")
            
            # Clean type label: dns_a → A RECORD, dns_mx → MX RECORD etc.
            clean_type = d_type.replace("dns_", "").upper() + " RECORD"
            
            # Wrap long lists at 3 per line to avoid overflow
            chunks = [vals[i:i+3] for i in range(0, len(vals), 3)]
            joined_vals = "\n".join(" • ".join(str(v) for v in chunk) for chunk in chunks)
            
            rows.append([
                Paragraph(f"<b>{clean_type}</b>", styles["body"]),
                Paragraph(joined_vals, styles["body"]),
                Paragraph(str(conf), styles["body"]),
            ])

    # Output other singular findings
    for f in other_findings[:25]:  # cap at 25 to avoid huge PDFs
        raw_val = f.context.get("masked_value", f.value)
        conf_label = f.context.get("confidence_label", f"{f.confidence:.0%}")
        clean_type = f.type.replace("_", " ").upper()
        rows.append([
            Paragraph(f"<b>{clean_type}</b><br/><font size='7' color='#6b7280'>{f.source}</font>", styles["body"]),
            Paragraph(str(raw_val), styles["body"]),
            Paragraph(str(conf_label), styles["body"]),
        ])

    if not rows:
        return Paragraph("No findings recorded.", styles["small"])

    # Wider data column, narrower type column
    t = Table([header] + rows, colWidths=[5.5 * cm, 11 * cm, 1.5 * cm])
    t.setStyle(TableStyle([
        ("BACKGROUND",    (0, 0), (-1, 0),  PANEL_BG),
        ("TEXTCOLOR",     (0, 0), (-1, 0),  WARN_YELLOW),
        ("FONTNAME",      (0, 0), (-1, 0),  "Helvetica-Bold"),
        ("ROWBACKGROUNDS",(0, 1), (-1, -1), [DARK_BG, PANEL_BG]),
        ("TEXTCOLOR",     (0, 1), (-1, -1), LIGHT_GREY),
        ("LEFTPADDING",   (0, 0), (-1, -1), 10),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 10),
        ("TOPPADDING",    (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("GRID",          (0, 0), (-1, -1), 1, PANEL_BORDER),
        ("LINEBELOW",     (0, 0), (-1, -1), 1, PANEL_BORDER),
        ("VALIGN",        (0, 0), (-1, -1), "TOP"),
        ("ALIGN",         (0, 0), (-1, -1), "LEFT"),
    ]))
    return t


def _predictions_table(scan: ScanResult, styles):
    header = [Paragraph(c, styles["label"]) for c in ["THREAT VECTOR", "PROB.", "CONF.", "AI EVIDENCE"]]
    rows = []
    for p in scan.predictions[:15]:
        evidence_text = "; ".join(p.evidence[:3])
        rows.append([
            Paragraph(p.threat,                    styles["body"]),
            Paragraph(f"{p.probability:.0%}",      styles["body"]),
            Paragraph(f"{p.confidence:.0%}",       styles["body"]),
            Paragraph(evidence_text or "—",        styles["small"]),
        ])

    if not rows:
        return Paragraph("No predictions generated.", styles["small"])

    t = Table([header] + rows, colWidths=[4.5 * cm, 1.5 * cm, 1.5 * cm, 9 * cm])
    t.setStyle(TableStyle([
        ("BACKGROUND",    (0, 0), (-1, 0),  PANEL_BG),
        ("TEXTCOLOR",     (0, 0), (-1, 0),  ACCENT_INDIGO),
        ("FONTNAME",      (0, 0), (-1, 0),  "Helvetica-Bold"),
        ("ROWBACKGROUNDS",(0, 1), (-1, -1), [DARK_BG, PANEL_BG]),
        ("TEXTCOLOR",     (0, 1), (-1, -1), LIGHT_GREY),
        ("LEFTPADDING",   (0, 0), (-1, -1), 10),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 10),
        ("TOPPADDING",    (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("GRID",          (0, 0), (-1, -1), 1, PANEL_BORDER),
        ("VALIGN",        (0, 0), (-1, -1), "TOP"),
    ]))
    return t


def _fixes_table(scan: ScanResult, styles):
    header = [Paragraph(c, styles["label"]) for c in ["PRIO", "SEV.", "TITLE", "REMEDIATION"]]
    rows = []
    for fix in sorted(scan.fixes, key=lambda x: x.priority)[:15]:
        sev_col = _severity_colour(fix.severity)
        sev_hex = sev_col.hexval()[2:]
        rows.append([
            Paragraph(str(fix.priority),                       styles["body"]),
            Paragraph(f"<font color='#{sev_hex}'><b>{fix.severity.upper()}</b></font>", styles["body"]),
            Paragraph(fix.title,                               styles["label"]),
            Paragraph(fix.description,                         styles["small"]),
        ])

    if not rows:
        return Paragraph("No fix suggestions generated.", styles["small"])

    t = Table([header] + rows, colWidths=[1.5 * cm, 2.0 * cm, 4 * cm, 9 * cm])
    t.setStyle(TableStyle([
        ("BACKGROUND",    (0, 0), (-1, 0),  PANEL_BG),
        ("TEXTCOLOR",     (0, 0), (-1, 0),  SUCCESS_GRN),
        ("FONTNAME",      (0, 0), (-1, 0),  "Helvetica-Bold"),
        ("ROWBACKGROUNDS",(0, 1), (-1, -1), [DARK_BG, PANEL_BG]),
        ("TEXTCOLOR",     (0, 1), (-1, -1), LIGHT_GREY),
        ("LEFTPADDING",   (0, 0), (-1, -1), 10),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 10),
        ("TOPPADDING",    (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("GRID",          (0, 0), (-1, -1), 1, PANEL_BORDER),
        ("VALIGN",        (0, 0), (-1, -1), "TOP"),
    ]))
    return t


def _attack_surface_table(scan: ScanResult, styles):
    atk = scan.attack_surface
    if not atk:
        return Paragraph("No attack surface data available.", styles["small"])

    data = [
        ["Total Subdomains Discovered",  str(atk.subdomains)],
        ["Public Buckets & Repositories",  str(atk.buckets + atk.repositories)],
        ["Raw Exposure Density Score",       f"{atk.exposure_density:.2f} / 100"],
    ]

    t = Table(data, colWidths=[8 * cm, 9 * cm])
    t.setStyle(TableStyle([
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [PANEL_BG, DARK_BG]),
        ("TEXTCOLOR",      (0, 0), (-1, -1), LIGHT_GREY),
        ("FONTNAME",       (0, 0), (0, -1),  "Helvetica-Bold"),
        ("LEFTPADDING",    (0, 0), (-1, -1), 12),
        ("RIGHTPADDING",   (0, 0), (-1, -1), 12),
        ("TOPPADDING",     (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING",  (0, 0), (-1, -1), 10),
        ("GRID",           (0, 0), (-1, -1), 1,  PANEL_BORDER),
    ]))
    return t


# ── Main public function ──────────────────────────────────────────────────────
def generate_pdf_report(scan: ScanResult) -> bytes:
    """
    Generate a PDF security report for the given ScanResult.
    Returns raw PDF bytes ready to be streamed as a download.
    """
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=1.5 * cm,
        rightMargin=1.5 * cm,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
        title=f"GhostAuditor Premium Report — {scan.domain}",
        author="GhostAuditor",
        subject="Deep Cyber Security Assessment",
    )

    S = _build_styles()
    story = []

    # ── Cover / Header ────────────────────────────────────────────────────────
    story.append(Spacer(1, 0.5 * cm))
    story.append(Paragraph("GhostAuditor", S["title"]))
    story.append(Paragraph("Enterprise OSINT Security Scan Report", S["subtitle"]))
    story.append(_divider(ACCENT_INDIGO, 2))
    story.append(Spacer(1, 0.5 * cm))

    # ── Overview ──────────────────────────────────────────────────────────────
    story.append(Paragraph("EXECUTIVE OVERVIEW", S["section"]))
    story.append(_overview_table(scan, S))
    story.append(Spacer(1, 0.8 * cm))

    # score explanation
    if scan.score_explanation:
        story.append(Paragraph("RISK SCORE SYNTHESIS", S["section"]))
        story.append(_divider())
        story.append(Paragraph(scan.score_explanation, S["body"]))
        story.append(Spacer(1, 0.8 * cm))

    # ── Insights ──────────────────────────────────────────────────────────────
    story.append(Paragraph("SECURITY POSTURE METRICS", S["section"]))
    story.append(_divider())
    story.append(_insights_table(scan, S))
    story.append(Spacer(1, 0.8 * cm))

    # ── Attack Surface ────────────────────────────────────────────────────────
    story.append(Paragraph("ATTACK SURFACE MAPPING", S["section"]))
    story.append(_divider())
    story.append(_attack_surface_table(scan, S))
    story.append(Spacer(1, 0.8 * cm))

    # ── LLM Report ───────────────────────────────────────────────────────────
    if scan.report:
        story.append(PageBreak())
        story.append(Paragraph("AI-GENERATED CONTEXT & ANALYSIS", S["section"]))
        story.append(_divider(ACCENT_INDIGO, 2))
        # Split on newlines and render each line individually
        for line in scan.report.split("\n"):
            line = line.strip()
            if not line:
                story.append(Spacer(1, 0.2 * cm))
            elif line.startswith("# "):
                story.append(Spacer(1, 0.4 * cm))
                story.append(Paragraph(line[2:].strip().upper(), S["section"]))
                story.append(Spacer(1, 0.2 * cm))
            elif line.startswith("- "):
                story.append(Paragraph("• " + line[2:].strip(), S["report_body"]))
            else:
                story.append(Paragraph(line, S["report_body"]))
        story.append(Spacer(1, 0.8 * cm))

    # ── Findings ──────────────────────────────────────────────────────────────
    story.append(PageBreak())
    story.append(Paragraph(f"EXTRACTED VULNERABILITIES ({len(scan.findings)} RAW)", S["section"]))
    story.append(_divider())
    story.append(_findings_table(scan, S))
    story.append(Spacer(1, 0.8 * cm))

    # ── Predictions ───────────────────────────────────────────────────────────
    story.append(Paragraph(f"AI THREAT PREDICTIONS ({len(scan.predictions)} TOTAL)", S["section"]))
    story.append(_divider())
    story.append(_predictions_table(scan, S))
    story.append(Spacer(1, 0.8 * cm))

    # ── Fix Suggestions ───────────────────────────────────────────────────────
    if scan.fixes:
        story.append(PageBreak())
        story.append(Paragraph(f"PRIORITIZED REMEDIATION PIPELINE ({len(scan.fixes)} ITEMS)", S["section"]))
        story.append(_divider())
        story.append(_fixes_table(scan, S))
        story.append(Spacer(1, 0.8 * cm))

    # ── Footer disclaimer ─────────────────────────────────────────────────────
    story.append(Spacer(1, 1 * cm))
    story.append(_divider(MUTED_GREY))
    story.append(Paragraph(
        "This security posture report was autonomously generated by GhostAuditor's OSINT engines. "
        "The metrics derived represent an external attacker's perspective using strictly non-intrusive public intelligence gathering. "
        "Confidence thresholds and probabilistic threats must be interpreted by qualified security personnel.",
        S["small"]
    ))

    doc.build(story, onFirstPage=_on_page, onLaterPages=_on_page)
    return buf.getvalue()
