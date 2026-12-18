# LevelPDF MCP Server (`levelpdf-mcp`)

[![francis-lhj1994/levelpdf-mcp MCP server](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp/badges/score.svg)](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)
[![Official MCP Registry](https://img.shields.io/badge/MCP_Registry-io.github.francis--lhj1994%2Flevelpdf--mcp_v2.2.0-111827)](https://registry.modelcontextprotocol.io/v0/servers?search=levelpdf)
[![MCP Server CI](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/ci.yml)
[![CodeQL](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/codeql.yml/badge.svg)](https://github.com/francis-lhj1994/levelpdf-mcp/actions/workflows/codeql.yml)
[![EN 16931 Verified by LevelPDF.com](https://levelpdf.com/api/v1/badge/en16931.svg)](https://levelpdf.com)
[![Zero Data Retention](https://img.shields.io/badge/GDPR-Zero_Data_Retention-059669)](https://levelpdf.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-francis-lhj1994-levelpdf-mcp-68b70f2a/badge.svg)](https://www.tensorblock.co/mcp/servers/github-francis-lhj1994-levelpdf-mcp-68b70f2a)


Official zero-dependency **Model Context Protocol (MCP)** stdio & Docker server (`io.github.francis-lhj1994/levelpdf-mcp` `v2.2.0`) for **[LevelPDF.com](https://levelpdf.com)** — bringing **European B2B E-Invoicing (`EN 16931`) validation, `BR-CO-15` auto-fixing, cross-border `FatturaPA` / `Facturae` / `KSeF` bridging, Stripe-to-XRechnung / Factur-X `ISO 19005-3 PDF/A-3b` conversion, and German KoSIT `Leitweg-ID` Mod 97-10 calculation** directly into **Claude Desktop, Claude Code, Cursor, Windsurf, and autonomous billing agents**.

---

## Inspect & Try Online on Glama

You can inspect `levelpdf-mcp` before installing it locally via its **[Glama MCP Server Directory listing](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)**:
- Browse the server's `EN 16931` e-invoicing tools, schemas, and check its quality score on **[Glama (`francis-lhj1994/levelpdf-mcp`)](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)**
- Test the server interactively online using **[MCP Inspector](https://glama.ai/mcp/inspector)**

---

## Live Browser Studio (26 Free Zero-Upload Tools · 708 Localized Pages)

Need interactive visual PDF & E-Invoicing tools with **0 bytes uploaded and 0 third-party egress (100% local browser RAM)**?
- **[LevelPDF.com Global Studio (26 Free Local Tools)](https://levelpdf.com)**
- **[Free Visual E-Invoice Generator (No Login · Local Seller Memory)](https://levelpdf.com/en/free-e-invoice-generator)**
- **[E-Rechnung erstellen kostenlos ohne Anmeldung (Deutsch)](https://levelpdf.com/de/e-rechnung-erstellen-kostenlos)**
- **[Générateur Factur-X 1.07 PDF/A-3b Gratuit (Français)](https://levelpdf.com/fr/generateur-factur-x-gratuit)**
- **[FatturaPA 1.2 (Italy SdI) → Peppol, XRechnung & Factur-X Converter](https://levelpdf.com/en/fatturapa-xml-to-peppol-xrechnung-facturx-converter)**
- **[Facturae 3.2 (Spain FACe/VeriFactu) → Peppol & EN 16931 Converter](https://levelpdf.com/en/spanish-facturae-xml-to-peppol-en16931-pdf-converter)**
- **[EN 16931 Schematron Validator & SHA-256 PDF Audit Certificate](https://levelpdf.com/en/en16931-schematron-validator)**
- **[Zero-Upload Local PDF Suite: Merge · Compress · Sign · 200-DPI Redact · PDF/A-3b · Unlock](https://levelpdf.com/en/merge-pdf)**
- **[OpenAPI 3.1 Spec](https://levelpdf.com/openapi.json)** · **[AI Discovery (`llms.txt` · 708 URLs)](https://levelpdf.com/llms.txt)**

---

## Exposed MCP Capabilities (`3` Tools · `2` Prompts · `2` Resources)

| Tool Name | Read-Only | Description |
| :--- | :---: | :--- |
| `validate_einvoice_xml` | Yes | Validate and optionally auto-fix (`BR-CO-10..16` cent summations & missing `currencyID`) any European `EN 16931` XML (`XRechnung 3.0`, `Factur-X 1.07`, `ZUGFeRD 2.3/2.4`, `Peppol BIS 3.0 UBL`, Polish `KSeF FA(3)`, Italian `FatturaPA 1.2.2`, or Spanish `Facturae 3.2.2`). |
| `bridge_stripe_to_einvoice` | Yes | Convert a Stripe Invoice JSON payload into compliant German `XRechnung 3.0 UBL`, Belgian `Peppol BIS 3.0 UBL`, French `Factur-X CII`, or `Factur-X ISO 19005-3 PDF/A-3b`. |
| `compute_german_leitweg_id` | Yes (Local) | Compute or verify the 2-digit `ISO 7064 Mod 97-10` check suffix for German B2G `Leitweg-ID` (`BT-10`) locally in memory with zero network calls. |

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

Or clone / run via Docker (`Dockerfile` included):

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
