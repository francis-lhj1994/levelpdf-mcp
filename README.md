# LevelPDF MCP Server (`levelpdf-mcp`)

[![francis-lhj1994/levelpdf-mcp MCP server](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp/badges/score.svg)](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)
[![Official MCP Registry](https://img.shields.io/badge/MCP_Registry-io.github.francis--lhj1994%2Flevelpdf--mcp_v2.4.0-111827)](https://registry.modelcontextprotocol.io/v0/servers?search=levelpdf)
[![MCP Server CI](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/ci.yml)
[![CodeQL](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/codeql.yml/badge.svg)](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/codeql.yml)
[![GHCR Docker](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/ghcr-docker.yml/badge.svg)](https://github.com/francis-lhj1994/levelpdf-mcp/pkgs/container/levelpdf-mcp)
[![2027 E-Invoice Ready](https://levelpdf.com/api/v1/badge/2027-ready.svg)](https://levelpdf.com)
[![Zero Data Retention](https://img.shields.io/badge/GDPR-Zero_Data_Retention-059669)](https://levelpdf.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-francis-lhj1994-levelpdf-mcp-68b70f2a/badge.svg)](https://www.tensorblock.co/mcp/servers/github-francis-lhj1994-levelpdf-mcp-68b70f2a)


Official zero-dependency **Model Context Protocol (MCP)** stdio & Docker server (`io.github.francis-lhj1994/levelpdf-mcp` `v2.4.0`) for **[LevelPDF.com](https://levelpdf.com)** — combining **4 pure-offline local European tax, payment & routing engines** (`9-Country EU VAT & Peppol EAS Checksum Verifier`, `SEPA IBAN Mod-97 + ISO 11649 RF`, `EPC069-12 SEPA GiroCode QR`, and `German KoSIT Leitweg-ID Mod 97-10`) with **stateless `EN 16931` validation (`XRechnung 3.0`, `Factur-X 1.07`, `ZUGFeRD 2.4`, `Peppol BIS 3.0`, `KSeF FA(3)`, `FatturaPA 1.2.2`, `Facturae 3.2.2`) and Stripe-to-`ISO 19005-3 PDF/A-3b` conversion** for **Claude Desktop, Claude Code, Cursor, Windsurf, and autonomous billing agents**.

---

## Inspect & Try Online on Glama

You can inspect `levelpdf-mcp` before installing it locally via its **[Glama MCP Server Directory listing](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)**:
- Browse the server's `EN 16931` e-invoicing tools, schemas, and check its quality score on **[Glama (`francis-lhj1994/levelpdf-mcp`)](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)**
- Test the server interactively online using **[MCP Inspector](https://glama.ai/mcp/inspector)**

---

## Live Browser Studio (30 Free Zero-Upload Tools · 1,002 Localized Pages)

Need interactive visual PDF & E-Invoicing tools with **0 bytes uploaded and 0 third-party egress (100% local browser RAM)**?
- **[LevelPDF.com Global Studio (30 Free Local Tools)](https://levelpdf.com)**
- **[Free Visual E-Invoice Generator (No Login · Local Seller Memory · Embedded SEPA QR)](https://levelpdf.com/en/free-e-invoice-generator)**
- **[Multi-Format E-Invoice XML & ZUGFeRD PDF to Excel (.CSV) & JSON Converter](https://levelpdf.com/en/convert-einvoice-xml-to-excel-csv-json)**
- **[ZUGFeRD & Factur-X Hybrid PDF vs. XML Discrepancy & IBAN-Fraud Detector](https://levelpdf.com/en/hybrid-pdf-xml-discrepancy-iban-fraud-checker)**
- **[Offline EU VAT ID, SIRET / KBO / NIP Checksum & Peppol Endpoint (EAS) Verifier](https://levelpdf.com/en/eu-vat-peppol-endpoint-checksum-verifier)**
- **[Free SEPA EPC069-12 QR-Code (GiroCode) Generator & Local PDF Stamper](https://levelpdf.com/en/sepa-epc-qr-code-invoice-generator)**
- **[E-Rechnung erstellen kostenlos ohne Anmeldung (Deutsch · Pflicht 01.01.2027)](https://levelpdf.com/de/e-rechnung-erstellen-kostenlos)**
- **[Générateur Factur-X 1.07 PDF/A-3b Gratuit (Français)](https://levelpdf.com/fr/generateur-factur-x-gratuit)**
- **[FatturaPA 1.2 (Italy SdI) → Peppol, XRechnung & Factur-X Converter](https://levelpdf.com/en/fatturapa-xml-to-peppol-xrechnung-facturx-converter)**
- **[Facturae 3.2 (Spain FACe/VeriFactu) → Peppol & EN 16931 Converter](https://levelpdf.com/en/spanish-facturae-xml-to-peppol-en16931-pdf-converter)**
- **[OpenAPI 3.1 Spec](https://levelpdf.com/openapi.json)** · **[AI Discovery (`llms.txt` · 1,002 URLs)](https://levelpdf.com/llms.txt)**

---

## Exposed MCP Capabilities (`6` Tools · `2` Prompts · `2` Resources)

| Tool Name | Execution | Description |
| :--- | :---: | :--- |
| `verify_eu_vat_and_peppol_id` | 100% Local Offline | Mathematically verify EU VAT IDs, French `SIRET`/`SIREN`/`TVA`, Belgian `KBO/BCE` (`0208`), German `USt-IdNr.`, Polish `NIP`, Italian `Partita IVA`, Spanish `NIF/CIF`, Dutch `BTW/KvK`, `ATU` & `CHE` (`0` network calls). |
| `compute_german_leitweg_id` | 100% Local Offline | Compute and format the 2-digit `ISO 7064 Mod 97-10` check suffix for German B2G `Leitweg-ID` (`BT-10`) locally in memory (`0` network calls). |
| `verify_sepa_iban_and_rf` | 100% Local Offline | Validate European SEPA IBANs (`ISO 13616 Mod-97` across 34 states) and compute/verify `ISO 11649 RF` structured Creditor References (`0` network calls). |
| `build_sepa_epc_qr_payload` | 100% Local Offline | Generate and validate official `EPC069-12 v002` UTF-8 SEPA Credit Transfer QR payloads (German GiroCode & EU banking QR, `0` network calls). |
| `validate_einvoice_xml` | Stateless Edge | Validate and optionally auto-fix (`BR-CO-10..16` cent summations & missing `currencyID`) any European `EN 16931` XML (`XRechnung 3.0`, `Factur-X 1.07`, `ZUGFeRD 2.4`, `Peppol BIS 3.0`, `KSeF FA(3)`, `FatturaPA 1.2.2`, or `Facturae 3.2.2`). |
| `bridge_stripe_to_einvoice` | Stateless Edge | Convert a Stripe Invoice JSON payload into compliant German `XRechnung 3.0 UBL`, Belgian `Peppol BIS 3.0 UBL`, French `Factur-X CII`, or `Factur-X ISO 19005-3 PDF/A-3b`. |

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
      "args": ["-y", "github:francis-lhj1994/levelpdf-mcp"],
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
