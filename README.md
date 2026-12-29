# LevelPDF MCP Server (`levelpdf-mcp`)

[![npm version](https://img.shields.io/npm/v/levelpdf-mcp?color=cb3837&logo=npm)](https://www.npmjs.com/package/levelpdf-mcp)
[![francis-lhj1994/levelpdf-mcp MCP server](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp/badges/score.svg)](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)
[![Official MCP Registry](https://img.shields.io/badge/MCP_Registry-io.github.francis--lhj1994%2Flevelpdf--mcp_v3.0.0-111827)](https://registry.modelcontextprotocol.io/v0/servers?search=levelpdf)
[![MCP Server CI](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/ci.yml)
[![CodeQL](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/codeql.yml/badge.svg)](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/codeql.yml)
[![GHCR Docker](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/ghcr-docker.yml/badge.svg)](https://github.com/francis-lhj1994/levelpdf-mcp/pkgs/container/levelpdf-mcp)
[![2027 E-Invoice Ready](https://levelpdf.com/api/v1/badge/2027-ready.svg)](https://levelpdf.com)
[![Zero Data Retention](https://img.shields.io/badge/GDPR-Zero_Data_Retention-059669)](https://levelpdf.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-francis-lhj1994-levelpdf-mcp-68b70f2a/badge.svg)](https://www.tensorblock.co/mcp/servers/github-francis-lhj1994-levelpdf-mcp-68b70f2a)

> [!TIP]
> **Prefer a Zero-Install Visual Browser UI (0 Bytes Uploaded · 100% Local Browser RAM · No Login)?**
> - **[Open All 39 Free Browser PDF & EU E-Invoicing Tools →](https://levelpdf.com)** ([DE `01.01.2027`](https://levelpdf.com/de) · [NL/BE Peppol](https://levelpdf.com/nl) · [FR Factur-X](https://levelpdf.com/fr))
> - **[Bulk 1–500 Peppol & XRechnung XML to Printable A4 PDF (.ZIP) →](https://levelpdf.com/en/bulk-peppol-xrechnung-xml-to-pdf-batch-validator)** · **[Single XML → PDF →](https://levelpdf.com/en/xrechnung-peppol-to-pdf)**
> - **[Download 23 SHA-256-Pinned XRechnung, ZUGFeRD PDF/A-3b, Peppol 0208 & SEPA Sample Test Files (.ZIP) →](https://levelpdf.com/en/xrechnung-zugferd-peppol-sample-xml-pdf-download)**
> - **1-Click Live Demos:** [🇩🇪 XRechnung + `#SKONTO#`](https://levelpdf.com/de/xrechnung-zugferd-anzeigen?sample=xrechnung-3-skonto-ubl) · [🇧🇪 Peppol `0208` → PDF](https://levelpdf.com/nl/peppol-ubl-naar-pdf?sample=peppol-be-0208-ubl) · [🚫 Forbidden `R008` Empty-Tag Fail](https://levelpdf.com/en/en16931-xml-validator?sample=negative-forbidden-peppol-r008-empty) · [🚨 IBAN-Fraud Check](https://levelpdf.com/de/zugferd-pdf-xml-abgleich-iban-betrug-pruefen?sample=negative-tampered-iban-pdfa3b)


Official zero-dependency **Model Context Protocol (MCP)** stdio & Docker server (`io.github.francis-lhj1994/levelpdf-mcp` `v3.0.0`, **`14` tools**) for **[LevelPDF.com](https://levelpdf.com)** — combining **4 pure-offline local European tax, payment & routing engines** (`9-Country EU VAT & Peppol EAS Checksum Verifier`, `SEPA IBAN Mod-97 + ISO 11649 RF`, `EPC069-12 SEPA GiroCode QR`, and `German KoSIT Leitweg-ID Mod 97-10`) with **stateless `EN 16931` validation (`63` discrete rules, GoBD `strictMode` + recorded `Before -> After` repair diffs across `XRechnung 3.0` incl. `KoSIT BR-DE-18 #SKONTO#` & `BT-149 BaseQuantity`, `Factur-X 1.07`, `ZUGFeRD 2.4`, `Peppol BIS 3.0` incl. `PEPPOL-EN16931-R008`, `KSeF FA(3)`, `FatturaPA 1.2.2`, `Facturae 3.2.2`), batch `XML -> A4 PDF (.ZIP)` auditing, `TypeCode 381` Credit Note (`Stornorechnung` / `Facture d’Avoir`) generation (`BT-25`/`BT-26`), statutory EU VAT Return (`ELSTER UStVA` / `CA3` / `BTW` / `ZM`) & `GoBD` `GDPdU index.xml` `SHA-256` manifest calculation, EU `Directive 2011/7/EU` statutory B2B late-payment interest (`§ 288 BGB`, `Art. L441-10` + `€40` flat fee) & 3-stage Dunning PDFs, `DATEV EXTF v700` / French `FEC` accounting export, `ISO 20022 SEPA pain.001` Credit Transfer & `pain.008` Direct Debit (`CORE`/`B2B`) batch XML + Mandate PDF generation, `camt.053` bank statement reconciliation (with Skonto tolerance), and Stripe-to-`ISO 19005-3 PDF/A-3b` conversion** for **Claude Desktop, Claude Code, Cursor, Windsurf, and autonomous accounting/ERP agents**.

---

## Inspect & Try Online on Glama

You can inspect `levelpdf-mcp` before installing it locally via its **[Glama MCP Server Directory listing](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)**:
- Browse the server's `EN 16931` e-invoicing tools, schemas, and check its quality score on **[Glama (`francis-lhj1994/levelpdf-mcp`)](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)**
- Test the server interactively online using **[MCP Inspector](https://glama.ai/mcp/inspector)**

---

## Live Browser Studio (39 Free Zero-Upload Tools · 1,548 Localized Pages)

Need interactive visual PDF & E-Invoicing tools with **0 bytes uploaded and 0 third-party egress (100% local browser RAM)**?
- **[LevelPDF.com Global Studio (39 Free Local Tools)](https://levelpdf.com)**
- **[EU 2011/7/EU Statutory B2B Late-Payment Interest (§ 288 BGB / L441-10 + €40) & 3-Stage Dunning PDF + SEPA QR](https://levelpdf.com/en/eu-late-payment-interest-dunning-notice-pdf-sepa-qr-generator)**
- **[ISO 20022 SEPA Direct Debit pain.008 (CORE & B2B) Batch XML, Creditor ID Verifier & Mandate PDF](https://levelpdf.com/en/sepa-direct-debit-pain008-xml-mandate-generator)**
- **[EU VAT Return (UStVA / CA3 / BTW / ZM) & GoBD GDPdU SHA-256 Audit ZIP Packager](https://levelpdf.com/en/eu-vat-return-ustva-ca3-gobd-audit-zip-archive)**
- **[1-Click EN 16931 Credit Note (381) / Stornorechnung / Facture d’Avoir Generator](https://levelpdf.com/en/einvoice-credit-note-381-cancellation-generator)**
- **[ISO 20022 camt.053 Bank Statement XML to Excel/DATEV CSV & E-Invoice Reconciler](https://levelpdf.com/en/camt053-bank-statement-xml-to-excel-csv-einvoice-reconciler)**
- **[Bulk E-Invoice XML to ISO 20022 SEPA pain.001 Bank Batch XML (Anti-Fraud Gate)](https://levelpdf.com/en/einvoice-xml-to-sepa-pain001-bank-batch-xml)**
- **[E-Invoice XML to DATEV Buchungsstapel (EXTF v700) & French FEC CSV](https://levelpdf.com/en/einvoice-xml-to-datev-extf-fec-accounting-csv)**
- **[Free Visual E-Invoice Generator (No Login · Local Seller Memory · Embedded SEPA QR)](https://levelpdf.com/en/free-e-invoice-generator)**
- **[Multi-Format E-Invoice XML & ZUGFeRD PDF to Excel (.CSV) & JSON Converter](https://levelpdf.com/en/convert-einvoice-xml-to-excel-csv-json)**
- **[ZUGFeRD & Factur-X Hybrid PDF vs. XML Discrepancy & IBAN-Fraud Detector](https://levelpdf.com/en/hybrid-pdf-xml-discrepancy-iban-fraud-checker)**
- **[Offline EU VAT ID, SIRET / KBO / NIP Checksum & Peppol Endpoint (EAS) Verifier](https://levelpdf.com/en/eu-vat-peppol-endpoint-checksum-verifier)**
- **[Free SEPA EPC069-12 QR-Code (GiroCode) Generator & Local PDF Stamper](https://levelpdf.com/en/sepa-epc-qr-code-invoice-generator)**
- **[E-Rechnung erstellen kostenlos ohne Anmeldung (Deutsch · Pflicht 01.01.2027)](https://levelpdf.com/de/e-rechnung-erstellen-kostenlos)**
- **[Générateur Factur-X 1.07 PDF/A-3b Gratuit (Français)](https://levelpdf.com/fr/generateur-factur-x-gratuit)**
- **[OpenAPI 3.1 Spec](https://levelpdf.com/openapi.json)** · **[AI Discovery (`llms.txt` · 1,548 URLs)](https://levelpdf.com/llms.txt)** · **[MCP Server Card](https://levelpdf.com/.well-known/mcp/server-card.json)**

---

## Exposed MCP Capabilities (`14` Tools · `2` Prompts · `2` Resources)

| Tool Name | Execution | Description |
| :--- | :---: | :--- |
| `verify_eu_vat_and_peppol_id` | 100% Local Offline | Mathematically verify EU VAT IDs, French `SIRET`/`SIREN`/`TVA`, Belgian `KBO/BCE` (`0208`), German `USt-IdNr.`, Polish `NIP`, Italian `Partita IVA`, Spanish `NIF/CIF`, Dutch `BTW/KvK`, `ATU` & `CHE` (`0` network calls). |
| `compute_german_leitweg_id` | 100% Local Offline | Compute and format the 2-digit `ISO 7064 Mod 97-10` check suffix for German B2G `Leitweg-ID` (`BT-10`) locally in memory (`0` network calls). |
| `verify_sepa_iban_and_rf` | 100% Local Offline | Validate European SEPA IBANs (`ISO 13616 Mod-97` across 34 states) and compute/verify `ISO 11649 RF` structured Creditor References (`0` network calls). |
| `build_sepa_epc_qr_payload` | 100% Local Offline | Generate and validate official `EPC069-12 v002` UTF-8 SEPA Credit Transfer QR payloads (German GiroCode & EU banking QR, `0` network calls). |
| `validate_einvoice_xml` | Stateless Edge | Validate and optionally auto-fix (`BR-CO-10..16` cent summations & missing `currencyID`) any European `EN 16931` XML (`XRechnung 3.0`, `Factur-X 1.07`, `ZUGFeRD 2.4`, `Peppol BIS 3.0`, `KSeF FA(3)`, `FatturaPA 1.2.2`, or `Facturae 3.2.2`). |
| `bridge_stripe_to_einvoice` | Stateless Edge | Convert a Stripe Invoice JSON payload into compliant German `XRechnung 3.0 UBL`, Belgian `Peppol BIS 3.0 UBL`, French `Factur-X CII`, or `Factur-X ISO 19005-3 PDF/A-3b`. |
| `export_einvoice_to_datev_fec` | Stateless Edge | Convert 1–50 e-invoice XMLs into German `DATEV EXTF v700` (`SKR03`/`SKR04`), balanced 18-column French DGFiP `FEC` (`PCG`), or Double-Entry ERP Journal CSV. |
| `generate_sepa_pain001_batch_xml` | Stateless Edge | Generate ISO 20022 SEPA `pain.001.001.09` / `.03` bank batch transfer XML from 1–50 EUR e-invoices with credit-note/non-EUR/IBAN quarantine. |
| `reconcile_camt053_bank_statement` | Stateless Edge | Parse ISO 20022 `camt.053` / `camt.052` bank statement XML into Excel/DATEV CSV and auto-reconcile `PAID`, `PARTIAL` & `UNPAID` e-invoices. |
| `generate_einvoice_credit_note` | Stateless Edge | Generate a 100% Schematron-valid `EN 16931` `TypeCode 381` Credit Note (`UBL <CreditNote>`, `CII 381` & optional `PDF/A-3b`) from any source invoice XML with `BT-25` & `BT-26` linkage. |
| `summarize_eu_vat_and_gobd_manifest` | Stateless Edge | Aggregate 1–100 e-invoices (netting `381` credit notes) into statutory EU VAT return boxes (`UStVA`, `CA3`, `BTW`, `Intervat`, `JPK_V7M`, `Modelo 303`, `LIPE`), `ZM`/`ICP` EC Sales Lists, `GoBD` `GDPdU index.xml`, and `SHA-256` hashes. |
| `generate_sepa_pain008_direct_debit_xml` | Stateless Edge | Generate ISO 20022 SEPA Direct Debit `pain.008.001.08`/`.02` (`CORE` & `B2B`) batch XML from 1–100 AR e-invoices (`BG-19`) or CSV with `EPC058-16` Creditor ID (`BT-90`) Mod 97-10 verification & 7-language A4 Mandate PDF. |
| `calculate_eu_late_payment_dunning` | Stateless Edge | Calculate EU `Directive 2011/7/EU` statutory B2B commercial default interest (`ACT/365` + `€40` flat fee across `DE`, `FR`, `NL`, `BE`, `ES`, `IT`, `PL`), overdue aging CSV, `EPC069-12` SEPA QR, and 3-stage 7-language A4 Dunning PDFs. |
| `batch_xml_to_pdf_audit` | Stateless Edge | Batch-validate 1–50 EN 16931 / Peppol / XRechnung / KSeF / FatturaPA / Facturae XMLs (with optional GoBD `strictMode` or recorded repair diffs) and optionally render printable A4 PDFs (`.ZIP` Base64) + audit CSV. |

- **Prompts:** `audit-eu-einvoice`, `convert-stripe-to-xrechnung`
- **Resources:** `einvoice://mandates/eu-2026-2027`, `einvoice://rules/en16931-core`

---

## Zero-Install Remote MCP Server (`https://levelpdf.com/mcp`)

Don't want to install anything locally? Connect Claude Code, Claude.ai, ChatGPT Connectors, Cursor, or VS Code directly to our stateless Cloudflare Edge **Streamable-HTTP MCP Server** (`0` data retention, no API key needed):

```bash
claude mcp add --transport http levelpdf https://levelpdf.com/mcp
```

Or in `.cursor/mcp.json` / `mcp.json`:

```json
{
  "mcpServers": {
    "levelpdf": {
      "url": "https://levelpdf.com/mcp"
    }
  }
}
```

---

## Quickstart — Local Stdio (`npx` / Node.js / Docker)

Run directly with `npx` (zero manual clone required — pure Node.js 18+ built-ins!):

```json
{
  "mcpServers": {
    "levelpdf": {
      "command": "npx",
      "args": ["-y", "levelpdf-mcp"],
      "env": {
        "LEVELPDF_API_URL": "https://levelpdf.com"
      }
    }
  }
}
```

Or run the official multi-arch (`linux/amd64`, `linux/arm64`) **GitHub Container Registry (`ghcr.io`) Docker image**:

```json
{
  "mcpServers": {
    "levelpdf": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "ghcr.io/francis-lhj1994/levelpdf-mcp:latest"]
    }
  }
}
```

Or clone & run directly with Node.js:

```bash
git clone https://github.com/francis-lhj1994/levelpdf-mcp.git
```

Add to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "levelpdf": {
      "command": "node",
      "args": ["/absolute/path/to/levelpdf-mcp/index.mjs"],
      "env": {
        "LEVELPDF_API_URL": "https://levelpdf.com"
      }
    }
  }
}
```

---

## Embed the `EN 16931` Compliance Badge in Your Repo or App

```markdown
[![EN 16931 Verified by LevelPDF.com](https://levelpdf.com/api/v1/badge/en16931.svg)](https://levelpdf.com)
```

## License

MIT © [LevelPDF.com](https://levelpdf.com)
