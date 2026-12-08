#!/usr/bin/env node
/**
 * LevelPDF.com — Official Model Context Protocol (MCP) Stdio Server (JSON-RPC 2.0)
 * Exposes EN 16931 validation, Stripe-to-XRechnung/Factur-X conversion, and German KoSIT Leitweg-ID
 * check-digit calculation to Claude Code, Claude Desktop, Cursor, and autonomous B2B billing agents.
 */
import readline from 'node:readline';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const API_BASE = process.env.LEVELPDF_API_URL || process.env.XMLPDF_API_URL || 'https://levelpdf.com';
const API_KEY = process.env.LEVELPDF_API_KEY || process.env.XMLPDF_API_KEY || '';

function mod97Alphanumeric(input) {
  const cleaned = String(input).replace(/\s+/g, '').toUpperCase();
  if (!/^[0-9A-Z]+$/.test(cleaned)) return -1;
  let expanded = '';
  for (let i = 0; i < cleaned.length; i++) {
    const code = cleaned.charCodeAt(i);
    expanded += code >= 65 && code <= 90 ? String(code - 55) : cleaned[i];
  }
  let remainder = 0;
  for (let i = 0; i < expanded.length; i += 7) {
    remainder = Number(String(remainder) + expanded.slice(i, i + 7)) % 97;
  }
  return remainder;
}

function computeLeitwegId(coarseId, fineId = '') {
  const base = `${String(coarseId).trim()}${String(fineId).trim()}`.toUpperCase();
  const rem = mod97Alphanumeric(`${base}00`);
  const check = String(98 - rem).padStart(2, '0');
  return `${String(coarseId).trim()}-${String(fineId).trim()}-${check}`;
}

const TOOLS = [
  {
    name: 'validate_einvoice_xml',
    description:
      'Validate and optionally auto-fix a European EN 16931 electronic invoice XML (German XRechnung 3.0, French Factur-X 1.07, ZUGFeRD 2.3/2.4, Belgian Peppol BIS Billing 3.0 UBL 2.1, UN/CEFACT CII, or Polish KSeF FA(3)) via LevelPDF stateless Edge validator (zero data retention). Returns rule-by-rule Schematron violations and optionally a repaired XML payload.',
    annotations: {
      title: 'Validate & Auto-Fix EN 16931 E-Invoice XML',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['xml'],
      properties: {
        xml: {
          type: 'string',
          description:
            'Raw UBL 2.1 Invoice/CreditNote, UN/CEFACT CrossIndustryInvoice (CII), or Polish KSeF FA(3) XML document string to validate against EN 16931 business rules.',
        },
        autoFix: {
          type: 'boolean',
          default: false,
          description:
            'When true, automatically recalculates BR-CO-10..16 cent-level monetary summations and repairs missing CII @currencyID attributes before returning the fixed XML.',
        },
      },
    },
  },
  {
    name: 'bridge_stripe_to_einvoice',
    description:
      'Convert a Stripe Invoice JSON object into a compliant European EN 16931 electronic invoice: German XRechnung 3.0 UBL, Peppol BIS Billing 3.0 UBL, French Factur-X 1.07 CII XML, or base64-encoded ISO 19005-3 PDF/A-3b hybrid Factur-X PDF via LevelPDF stateless Edge API (zero data retention).',
    annotations: {
      title: 'Convert Stripe Invoice JSON to XRechnung / Factur-X / Peppol',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['stripePayload'],
      properties: {
        stripePayload: {
          type: 'object',
          description:
            'Stripe Invoice JSON object (containing customer, lines, currency, tax/total fields, and optional seller/buyer VAT metadata).',
        },
        outputFormat: {
          type: 'string',
          enum: ['xrechnung-ubl', 'peppol-ubl', 'facturx-cii', 'facturx-pdf'],
          default: 'xrechnung-ubl',
          description:
            'Target European e-invoice format: "xrechnung-ubl" (German XRechnung 3.0 UBL 2.1), "peppol-ubl" (Peppol BIS Billing 3.0), "facturx-cii" (UN/CEFACT CII XML), or "facturx-pdf" (hybrid ISO 19005-3 PDF/A-3b).',
        },
      },
    },
  },
  {
    name: 'compute_german_leitweg_id',
    description:
      'Compute and format a complete German B2G XRechnung Leitweg-ID (BT-10 buyer reference) with its official 2-digit ISO/IEC 7064 Mod 97-10 check digit from a coarse routing prefix (Grobadressierung) and fine address (Feinadressierung). Runs 100% locally in memory with zero network calls.',
    annotations: {
      title: 'Compute German XRechnung Leitweg-ID Check Digit (Mod 97-10)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['coarseId', 'fineId'],
      properties: {
        coarseId: {
          type: 'string',
          description:
            '2-to-12 digit German federal/state/municipal Grobadressierung prefix (for example "04011000" for Bremen or "991" for federal portals).',
        },
        fineId: {
          type: 'string',
          description:
            'Alphanumeric Feinadressierung organizational unit identifier (up to 30 characters, for example "1234512345" or "06").',
        },
      },
    },
  },
];

export async function handleMcpRequest(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;

  if (typeof method === 'string' && method.startsWith('notifications/')) {
    return null;
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'initialize') {
    const requestedVersion = params?.protocolVersion;
    const supportedVersions = ['2024-11-05', '2025-03-26', '2025-06-18'];
    const protocolVersion = supportedVersions.includes(requestedVersion)
      ? requestedVersion
      : '2024-11-05';
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: 'levelpdf-mcp', version: '2.0.0' },
      },
    };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { tools: TOOLS },
    };
  }

  if (method === 'resources/list') {
    return { jsonrpc: '2.0', id, result: { resources: [] } };
  }

  if (method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: [] } };
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const args = params?.arguments || {};

    try {
      if (toolName === 'compute_german_leitweg_id') {
        const leitwegId = computeLeitwegId(args.coarseId, args.fineId);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify({ valid: true, leitwegId }) }],
          },
        };
      }

      const headers = { 'Content-Type': 'application/json' };
      if (API_KEY) headers.Authorization = `Bearer ${API_KEY}`;

      if (toolName === 'validate_einvoice_xml') {
        const res = await fetch(`${API_BASE}/api/v1/validate`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ xml: args.xml, autoFix: Boolean(args.autoFix) }),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      if (toolName === 'bridge_stripe_to_einvoice') {
        const res = await fetch(`${API_BASE}/api/v1/bridge/stripe`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            stripePayload: args.stripePayload,
            outputFormat: args.outputFormat || 'xrechnung-ubl',
          }),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown MCP tool: ${toolName}` },
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
        },
      };
    }
  }

  if (id === undefined) return null;
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Unsupported method: ${method}` },
  };
}

const isDirectEntry = (() => {
  if (!process.argv[1]) return false;
  try {
    const resolvedArg = fs.realpathSync(process.argv[1]);
    return (
      import.meta.url === pathToFileURL(process.argv[1]).href ||
      import.meta.url === pathToFileURL(resolvedArg).href
    );
  } catch {
    return import.meta.url === pathToFileURL(process.argv[1]).href;
  }
})();

if (isDirectEntry) {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on('line', async (line) => {
    if (!line.trim()) return;
    try {
      const req = JSON.parse(line);
      const res = await handleMcpRequest(req);
      if (res) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch {
      // Ignore malformed stdio line
    }
  });
}
