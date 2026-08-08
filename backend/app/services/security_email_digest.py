"""
Security Email Digest — Daily admin notification of security events.

Sends a formatted HTML email digest summarizing:
- Brute-force lockout events
- Failed login patterns (top IPs, top emails)
- Active lockouts
- Login success/failure summary

Uses the existing SMTP infrastructure from auth_service.py.
"""
from __future__ import annotations

import asyncio
import logging
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import TYPE_CHECKING

from app.core.security_monitor import get_security_dashboard

if TYPE_CHECKING:
    from app.core.config import Settings

__all__ = ["send_security_digest"]

logger = logging.getLogger("pcm.security.digest")


def _build_digest_html(dashboard: dict, period_label: str) -> str:
    """Build an HTML email body from the security dashboard data."""
    summary = dashboard["summary"]
    active_lockouts = dashboard["active_lockouts"]
    top_ips = dashboard["top_offending_ips"]
    top_emails = dashboard["top_offending_emails"]
    recent_lockouts = dashboard["recent_lockout_events"]
    recent_events = dashboard["recent_login_events"]

    # Determine alert level
    failure_rate = summary.get("failure_rate_percent", 0)
    lockout_count = summary.get("active_lockouts", 0)
    if failure_rate > 50 or lockout_count > 5:
        alert_color = "#dc3545"
        alert_label = "🔴 HIGH ALERT"
    elif failure_rate > 20 or lockout_count > 2:
        alert_color = "#fd7e14"
        alert_label = "🟠 ELEVATED"
    else:
        alert_color = "#28a745"
        alert_label = "🟢 NORMAL"

    html_parts = [
        "<!DOCTYPE html>",
        "<html><head><meta charset='utf-8'></head>",
        "<body style='font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif; color: #1a1a2e; max-width: 680px; margin: 0 auto; padding: 20px;'>",
        f"<div style='background: {alert_color}; color: white; padding: 12px 20px; border-radius: 8px 8px 0 0; font-size: 14px; font-weight: 600;'>{alert_label} — Security Digest</div>",
        "<div style='background: #f8f9fa; padding: 20px; border: 1px solid #dee2e6; border-top: none; border-radius: 0 0 8px 8px;'>",
        f"<h2 style='margin: 0 0 16px 0; color: #1a1a2e;'>Predictive Corrosion Modeling — Security Digest</h2>",
        f"<p style='color: #6c757d; margin: 0 0 20px 0;'>Period: {period_label}</p>",
        # Summary table
        "<table style='width: 100%; border-collapse: collapse; margin-bottom: 20px;'>",
        "<tr>",
        f"<td style='padding: 12px; background: white; border: 1px solid #dee2e6; text-align: center; border-radius: 4px;'><div style='font-size: 28px; font-weight: 700; color: {alert_color};'>{summary['total_login_events']}</div><div style='font-size: 12px; color: #6c757d;'>Total Events</div></td>",
        f"<td style='padding: 12px; background: white; border: 1px solid #dee2e6; text-align: center; border-radius: 4px;'><div style='font-size: 28px; font-weight: 700; color: #28a745;'>{summary['successful_logins']}</div><div style='font-size: 12px; color: #6c757d;'>Successful</div></td>",
        f"<td style='padding: 12px; background: white; border: 1px solid #dee2e6; text-align: center; border-radius: 4px;'><div style='font-size: 28px; font-weight: 700; color: #dc3545;'>{summary['failed_logins']}</div><div style='font-size: 12px; color: #6c757d;'>Failed</div></td>",
        f"<td style='padding: 12px; background: white; border: 1px solid #dee2e6; text-align: center; border-radius: 4px;'><div style='font-size: 28px; font-weight: 700; color: {alert_color};'>{failure_rate}%</div><div style='font-size: 12px; color: #6c757d;'>Failure Rate</div></td>",
        "</tr></table>",
    ]

    # Active lockouts
    if active_lockouts:
        html_parts.append("<h3 style='color: #dc3545; margin: 16px 0 8px 0;'>🚨 Active Lockouts</h3>")
        html_parts.append("<table style='width: 100%; border-collapse: collapse;'>")
        html_parts.append("<tr style='background: #1a1a2e; color: white;'><th style='padding: 8px; text-align: left;'>IP Address</th><th style='padding: 8px; text-align: center;'>Remaining</th></tr>")
        for lo in active_lockouts:
            mins = lo['lockout_remaining_seconds'] // 60
            secs = lo['lockout_remaining_seconds'] % 60
            html_parts.append(f"<tr><td style='padding: 8px; border-bottom: 1px solid #dee2e6;'>{lo['ip']}</td><td style='padding: 8px; border-bottom: 1px solid #dee2e6; text-align: center;'>{mins}m {secs}s</td></tr>")
        html_parts.append("</table>")
    else:
        html_parts.append("<h3 style='color: #28a745; margin: 16px 0 8px 0;'>✅ No Active Lockouts</h3>")

    # Top offending IPs
    if top_ips:
        html_parts.append("<h3 style='color: #1a1a2e; margin: 16px 0 8px 0;'>🔍 Top Offending IPs</h3>")
        html_parts.append("<table style='width: 100%; border-collapse: collapse;'>")
        html_parts.append("<tr style='background: #1a1a2e; color: white;'><th style='padding: 8px; text-align: left;'>IP Address</th><th style='padding: 8px; text-align: center;'>Failed Attempts</th></tr>")
        for item in top_ips[:5]:
            html_parts.append(f"<tr><td style='padding: 8px; border-bottom: 1px solid #dee2e6; font-family: monospace;'>{item['ip']}</td><td style='padding: 8px; border-bottom: 1px solid #dee2e6; text-align: center;'>{item['failures']}</td></tr>")
        html_parts.append("</table>")

    # Top offending emails
    if top_emails:
        html_parts.append("<h3 style='color: #1a1a2e; margin: 16px 0 8px 0;'>📧 Top Offending Emails (masked)</h3>")
        html_parts.append("<table style='width: 100%; border-collapse: collapse;'>")
        html_parts.append("<tr style='background: #1a1a2e; color: white;'><th style='padding: 8px; text-align: left;'>Email</th><th style='padding: 8px; text-align: center;'>Failed Attempts</th></tr>")
        for item in top_emails[:5]:
            html_parts.append(f"<tr><td style='padding: 8px; border-bottom: 1px solid #dee2e6;'>{item['email']}</td><td style='padding: 8px; border-bottom: 1px solid #dee2e6; text-align: center;'>{item['failures']}</td></tr>")
        html_parts.append("</table>")

    # Recent lockout events
    if recent_lockouts:
        html_parts.append("<h3 style='color: #dc3545; margin: 16px 0 8px 0;'>🔒 Recent Lockout Events</h3>")
        html_parts.append("<table style='width: 100%; border-collapse: collapse;'>")
        html_parts.append("<tr style='background: #1a1a2e; color: white;'><th style='padding: 8px; text-align: left;'>Time (UTC)</th><th style='padding: 8px; text-align: left;'>IP</th><th style='padding: 8px; text-align: left;'>Email</th><th style='padding: 8px; text-align: center;'>Duration</th></tr>")
        for ev in recent_lockouts[-10:]:
            ts = datetime.fromtimestamp(ev['timestamp'], tz=timezone.utc).strftime('%Y-%m-%d %H:%M')
            mins = ev['lockout_seconds'] // 60
            html_parts.append(f"<tr><td style='padding: 6px; border-bottom: 1px solid #dee2e6; font-size: 12px;'>{ts}</td><td style='padding: 6px; border-bottom: 1px solid #dee2e6; font-family: monospace; font-size: 12px;'>{ev['ip']}</td><td style='padding: 6px; border-bottom: 1px solid #dee2e6; font-size: 12px;'>{ev['email']}</td><td style='padding: 6px; border-bottom: 1px solid #dee2e6; text-align: center; font-size: 12px;'>{mins}m</td></tr>")
        html_parts.append("</table>")

    # Footer
    html_parts.extend([
        "<hr style='border: none; border-top: 1px solid #dee2e6; margin: 20px 0;'>",
        "<p style='color: #6c757d; font-size: 11px; margin: 0;'>This is an automated security digest from Predictive Corrosion Modeling.</p>",
        "<p style='color: #6c757d; font-size: 11px; margin: 0;'>Patent Pending · Deterministic Corrosion Intelligence</p>",
        "</div></body></html>",
    ])

    return "\n".join(html_parts)


def _build_digest_text(dashboard: dict, period_label: str) -> str:
    """Build a plain text fallback for the email digest."""
    summary = dashboard["summary"]
    lines = [
        "PREDICTIVE CORROSION MODELING — SECURITY DIGEST",
        f"Period: {period_label}",
        "",
        "=== SUMMARY ===",
        f"  Total Events:    {summary['total_login_events']}",
        f"  Successful:      {summary['successful_logins']}",
        f"  Failed:          {summary['failed_logins']}",
        f"  Failure Rate:    {summary['failure_rate_percent']}%",
        f"  Active Lockouts: {summary['active_lockouts']}",
        f"  Offending IPs:   {summary['unique_offending_ips']}",
        "",
    ]

    active = dashboard["active_lockouts"]
    if active:
        lines.append("=== ACTIVE LOCKOUTS ===")
        for lo in active:
            lines.append(f"  {lo['ip']} — {lo['lockout_remaining_seconds']}s remaining")
        lines.append("")

    top_ips = dashboard["top_offending_ips"]
    if top_ips:
        lines.append("=== TOP OFFENDING IPs ===")
        for item in top_ips[:5]:
            lines.append(f"  {item['ip']:30s} {item['failures']} failures")
        lines.append("")

    lines.append("— End of digest —")
    return "\n".join(lines)


def send_security_digest(settings: "Settings") -> bool:
    """
    Send the daily security digest email to configured admin addresses.
    Called from the lifespan scheduler or manually via the API endpoint.

    Returns True if email was sent successfully.
    """
    admin_emails = [e.strip() for e in (settings.security_admin_emails or "").split(",") if e.strip()]
    if not admin_emails:
        logger.warning("No security_admin_emails configured; skipping digest")
        return False

    smtp_host = settings.smtp_host
    smtp_from = settings.smtp_from_email
    if not smtp_host or not smtp_from:
        logger.warning("SMTP not configured; skipping security digest")
        return False

    # Gather dashboard data
    now = datetime.now(timezone.utc)
    period_label = f"Last 24 hours — {now.strftime('%Y-%m-%d %H:%M UTC')}"
    dashboard = get_security_dashboard()

    # Build email
    subject = f"[PCM Security Digest] {now.strftime('%Y-%m-%d')} — {dashboard['summary']['active_lockouts']} lockouts, {dashboard['summary']['failed_logins']} failed logins"
    html_body = _build_digest_html(dashboard, period_label)
    text_body = _build_digest_text(dashboard, period_label)

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = smtp_from
    msg["To"] = ", ".join(admin_emails)
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(smtp_host, settings.smtp_port, timeout=15) as smtp:
            if settings.smtp_use_tls:
                smtp.starttls()
            if settings.smtp_username and settings.smtp_password:
                smtp.login(settings.smtp_username, settings.smtp_password)
            smtp.send_message(msg)
        logger.info("Security digest sent to %s", ", ".join(admin_emails))
        return True
    except Exception:
        logger.exception("Failed to send security digest email")
        return False
