# RadarPulse

**Stealth Competitor Price, Tender and Regulatory Change-Radar**

Built by PyCentric (Open-Core MIT License, Layer 3 Venture, Wave 1).

## Overview
Detects semantic competitor price, SKU, and regulatory portal diffs while formatting <2KB WhatsApp Cloud API alert payloads in integer ZAR cents.

- **Reused Platform Engines:** WebCrawler, pc_osint_harvester, pc_telecom_whatsapp, pc_fintech_rails
- **Standard Sovereign Pricing:** R6,200/mo (`620000` ZAR cents) / $350/mo
- **7-Day Close GTM Wedge:** Free 7-day watch on 3 competitor URLs with live WhatsApp price-drop alerts.

## Quickstart
```bash
uv sync
uv run pytest --cov=src/radarpulse --cov-report=term-missing
uv run radarpulse doctor
uv run radarpulse evaluate --workspace-id acme --target-ref https://acme.co.za
```
