#!/usr/bin/env node
/**
 * LevelPDF.com — Official Model Context Protocol (MCP) Stdio Server (JSON-RPC 2.0)
 * Exposes EN 16931 validation, Stripe-to-XRechnung/Factur-X conversion, and German KoSIT Leitweg-ID
 * check-digit calculation to Claude Code, Claude Desktop, Cursor, and autonomous B2B billing agents.
 */
import readline from 'node:readline';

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
      'Validate and optionally auto-fix a European EN 16931 electronic invoice XML (XRechnung 3.0, Factur-X 1.07, ZUGFeRD 2.3, Peppol BIS 3.0, or Polish KSeF FA(3)).',
    inputSchema: {
      type: 'object',
      required: ['xml'],
      properties: {
        xml: { type: 'string', description: 'Raw UBL 2.1, UN/CEFACT CII, or KSeF XML string' },
        autoFix: { type: 'boolean', description: 'Recalculate BR-CO-10..16 cent summations & missing currencyID' },
      },
    },
  },
  {
    name: 'bridge_stripe_to_einvoice',
    description:
      'Convert a Stripe invoice JSON payload into compliant German XRechnung 3.0 UBL, Belgian Peppol BIS 3.0 UBL, or French Factur-X PDF/A-3b.',
    inputSchema: {
      type: 'object',
      required: ['stripePayload'],
      properties: {
        stripePayload: { type: 'object', description: 'Stripe invoice object' },
        outputFormat: {
          type: 'string',
          enum: ['xrechnung-ubl', 'peppol-ubl', 'facturx-cii', 'facturx-pdf'],
        },
      },
    },
  },
  {
    name: 'compute_german_leitweg_id',
    description:
      'Compute or verify the official 2-digit ISO 7064 Mod 97-10 check suffix for a German B2G XRechnung Leitweg-ID (BT-10).',
    inputSchema: {
      type: 'object',
      required: ['coarseId', 'fineId'],
      properties: {
        coarseId: { type: 'string', description: '2-12 digit Grobadressierung (e.g. "04011000")' },
        fineId: { type: 'string', description: 'Alphanumeric Feinadressierung (e.g. "1234512345")' },
      },
    },
  },
];

export async function handleMcpRequest(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;

  if (method === 'notifications/initialized') return null;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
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

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Unsupported method: ${method}` },
  };
}

// Start stdio loop when invoked directly via CLI
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`) {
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
