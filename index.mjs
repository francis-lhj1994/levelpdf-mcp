#!/usr/bin/env node
/**
 * LevelPDF.com — Official Model Context Protocol (MCP) Stdio Server v2.8.0 (12 Tools, JSON-RPC 2.0)
 * Exposes 4 pure-offline local European tax/payment/routing engines (9-country EU VAT & Peppol EAS check-digit math,
 * KoSIT Leitweg-ID Mod 97-10, SEPA IBAN ISO 13616 + ISO 11649 RF, and EPC069-12 SEPA GiroCode QR payload builder)
 * alongside stateless EN 16931 XML validation (XRechnung, Factur-X, ZUGFeRD, Peppol, KSeF, FatturaPA, Facturae)
 * and Stripe-to-EN-16931 PDF/A-3b conversion.
 */
import readline from 'node:readline';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const API_BASE = process.env.LEVELPDF_API_URL || process.env.XMLPDF_API_URL || 'https://levelpdf.com';
const API_KEY = process.env.LEVELPDF_API_KEY || process.env.XMLPDF_API_KEY || '';

const IBAN_LENGTH_BY_COUNTRY = {
  AT: 20, BE: 16, BG: 22, CH: 21, CY: 28, CZ: 24, DE: 22, DK: 18,
  EE: 20, ES: 24, FI: 18, FR: 27, GB: 22, GR: 27, HR: 21, HU: 28,
  IE: 22, IS: 26, IT: 27, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27,
  MT: 31, NL: 18, NO: 15, PL: 28, PT: 25, RO: 24, SE: 24, SI: 19, SK: 24,
};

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

function validateSepaIbanLocal(rawIban) {
  const normalized = String(rawIban || '').replace(/[\s-]+/g, '').toUpperCase();
  if (normalized.length < 15 || normalized.length > 34 || !/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(normalized)) {
    return { valid: false, normalized, reason: 'Invalid IBAN structure (expected 2-letter ISO country + 2 check digits + BBAN).' };
  }
  const country = normalized.slice(0, 2);
  const expectedLen = IBAN_LENGTH_BY_COUNTRY[country];
  if (expectedLen && normalized.length !== expectedLen) {
    return { valid: false, normalized, country, reason: `Country ${country} requires ${expectedLen} characters (got ${normalized.length}).` };
  }
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  if (mod97Alphanumeric(rearranged) !== 1) {
    return { valid: false, normalized, country, reason: 'ISO 13616 Modulo-97 checksum failed.' };
  }
  const grouped = normalized.replace(/(.{4})/g, '$1 ').trim();
  return { valid: true, normalized, grouped, country };
}

function computeIso11649RfReference(rawRef) {
  const base = String(rawRef || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 21);
  if (!base) return null;
  if (base.startsWith('RF') && base.length >= 5) {
    const rearranged = base.slice(4) + base.slice(0, 4);
    return {
      creditorReferenceRf: base,
      valid: mod97Alphanumeric(rearranged) === 1,
    };
  }
  const rem = mod97Alphanumeric(`${base}RF00`);
  const check = String(98 - rem).padStart(2, '0');
  return {
    creditorReferenceRf: `RF${check}${base}`,
    valid: true,
  };
}

function buildEpcSepaPayloadLocal({ beneficiaryName, iban, bic = '', amountEur, remittanceText = '', creditorReferenceRf = '' }) {
  const name = String(beneficiaryName || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 70);
  if (!name) {
    return { valid: false, reason: 'beneficiaryName (1-70 characters) is required by EPC069-12.' };
  }
  const ibanRes = validateSepaIbanLocal(iban);
  if (!ibanRes.valid) {
    return { valid: false, reason: ibanRes.reason, normalizedIban: ibanRes.normalized };
  }
  const cleanBic = String(bic || '').replace(/\s+/g, '').toUpperCase();
  if (cleanBic && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(cleanBic)) {
    return { valid: false, reason: 'BIC must be 8 or 11 alphanumeric characters (or omitted within EEA).' };
  }
  let formattedAmount = '';
  if (amountEur !== undefined && amountEur !== null && Number(amountEur) > 0) {
    const amt = Math.round(Number(amountEur) * 100) / 100;
    if (amt < 0.01 || amt > 999999999.99) {
      return { valid: false, reason: 'amountEur must be between 0.01 and 999999999.99.' };
    }
    formattedAmount = `EUR${amt.toFixed(2)}`;
  }
  const cleanRf = String(creditorReferenceRf || '').replace(/\s+/g, '').toUpperCase().slice(0, 35);
  const cleanText = cleanRf ? '' : String(remittanceText || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 140);

  const lines = [
    'BCD',
    '002',
    '1',
    'SCT',
    cleanBic,
    name,
    ibanRes.normalized,
    formattedAmount,
    '',
    cleanRf,
    cleanText,
  ];
  while (lines.length > 8 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  const payload = lines.join('\n');
  const byteLength = Buffer.byteLength(payload, 'utf8');
  if (byteLength > 331) {
    return { valid: false, reason: `EPC069-12 payload exceeds 331 UTF-8 bytes (${byteLength} bytes).` };
  }
  return {
    valid: true,
    standard: 'EPC069-12 v002',
    errorCorrectionLevel: 'M',
    byteLength,
    normalizedIban: ibanRes.normalized,
    formattedAmount: formattedAmount || null,
    payload,
  };
}

function luhnDigitsValid(digits) {
  if (!/^[0-9]+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function verifyEuTaxAndPeppolIdLocal(rawInput, countryHint = 'AUTO') {
  const trimmed = String(rawInput || '').trim();
  const compact = trimmed
    .toUpperCase()
    .replace(/\b(?:MWST|TVA|IVA|BTW)\b/g, '')
    .replace(/[\s./_-]+/g, '');
  const mkXml = (scheme, ep, vat) => ({
    ublEndpointXml: `<cbc:EndpointID schemeID="${scheme}">${ep}</cbc:EndpointID>`,
    ciiUriXml: `<ram:URIID schemeID="${scheme}">${ep}</ram:URIID>`,
    ...(vat ? { bt31CompanyId: vat } : {}),
  });

  // DE Leitweg-ID (0204)
  if (/^[0-9]{2,12}-[A-Z0-9-]{1,30}-[0-9]{2}$/i.test(trimmed.replace(/\s+/g, ''))) {
    const norm = trimmed.replace(/\s+/g, '').toUpperCase();
    const lastDash = norm.lastIndexOf('-');
    const base = norm.slice(0, lastDash).replace(/-/g, '');
    const rem = mod97Alphanumeric(`${base}00`);
    const expected = String(98 - rem).padStart(2, '0');
    const valid = norm.slice(lastDash + 1) === expected;
    return { valid, countryCode: 'DE', detectedKind: 'DE_LEITWEG_ID', normalizedId: norm, peppolEasScheme: '0204', peppolEndpointId: norm, ...mkXml('0204', norm) };
  }
  // CH CHE-xxx.xxx.xxx (0183)
  if (/^CHE[0-9]{9}$/.test(compact)) {
    const d = compact.slice(3);
    const w = [5, 4, 3, 2, 7, 6, 5, 4];
    let s = 0;
    for (let i = 0; i < 8; i++) s += Number(d[i]) * w[i];
    const exp = (11 - (s % 11)) % 11;
    const valid = exp !== 10 && String(exp) === d[8];
    return { valid, countryCode: 'CH', detectedKind: 'CH_UID_MWST', normalizedId: compact, peppolEasScheme: '0183', peppolEndpointId: compact, ...mkXml('0183', compact, compact) };
  }
  // AT ATU + 8 digits (9915)
  if (/^ATU[0-9]{8}$/.test(compact)) {
    const d = compact.slice(3);
    let s = 0;
    for (let i = 0; i < 7; i++) {
      const n = Number(d[i]);
      s += i % 2 === 1 ? Math.floor((n * 2) / 10) + ((n * 2) % 10) : n;
    }
    const exp = String((10 - ((s + 4) % 10)) % 10);
    return { valid: exp === d[7], countryCode: 'AT', detectedKind: 'AT_UID', normalizedId: compact, peppolEasScheme: '9915', peppolEndpointId: compact, ...mkXml('9915', compact, compact) };
  }
  // DE USt-IdNr. (9930, ISO 7064 Mod 11,10)
  if (/^DE[0-9]{9}$/.test(compact) || (countryHint === 'DE' && /^[0-9]{9}$/.test(compact))) {
    const d = compact.startsWith('DE') ? compact.slice(2) : compact;
    let p = 10;
    for (let i = 0; i < 8; i++) {
      let s = (Number(d[i]) + p) % 10;
      if (s === 0) s = 10;
      p = (2 * s) % 11;
    }
    const exp = String((11 - p) % 10);
    const vat = `DE${d}`;
    return { valid: !/^0+$/.test(d.slice(0, 8)) && exp === d[8], countryCode: 'DE', detectedKind: 'DE_UST_IDNR', normalizedId: vat, peppolEasScheme: '9930', peppolEndpointId: vat, ...mkXml('9930', vat, vat) };
  }
  // FR TVA (0225) & SIRET (0009)
  if (/^FR[0-9A-HJ-NP-Z]{2}[0-9]{9}$/.test(compact)) {
    const key = compact.slice(2, 4);
    const siren = compact.slice(4);
    const expKey = String((12 + 3 * (Number(siren) % 97)) % 97).padStart(2, '0');
    const valid = luhnDigitsValid(siren) && (!/^[0-9]{2}$/.test(key) || key === expKey);
    return { valid, countryCode: 'FR', detectedKind: 'FR_TVA', normalizedId: compact, peppolEasScheme: '0225', peppolEndpointId: siren, ...mkXml('0225', siren, compact) };
  }
  if (/^[0-9]{14}$/.test(compact)) {
    const siren = compact.slice(0, 9);
    const isLaPoste = siren === '356000000';
    const dSum = compact.split('').reduce((a, c) => a + Number(c), 0);
    const valid = isLaPoste ? dSum % 5 === 0 || luhnDigitsValid(compact) : luhnDigitsValid(siren) && luhnDigitsValid(compact);
    const tva = `FR${String((12 + 3 * (Number(siren) % 97)) % 97).padStart(2, '0')}${siren}`;
    return { valid, countryCode: 'FR', detectedKind: 'FR_SIRET', normalizedId: compact, peppolEasScheme: '0009', peppolEndpointId: compact, ...mkXml('0009', compact, valid ? tva : undefined) };
  }
  // BE KBO/BCE (0208 without BE prefix!)
  if (/^BE[0-9]{9,10}$/.test(compact) || (countryHint === 'BE' && /^[01][0-9]{9}$/.test(compact)) || /^0[2-9][0-9]{8}$/.test(compact)) {
    const raw = compact.startsWith('BE') ? compact.slice(2) : compact;
    const d10 = raw.length === 9 ? `0${raw}` : raw;
    const exp = String(97 - (Number(d10.slice(0, 8)) % 97)).padStart(2, '0');
    const valid = (d10[0] === '0' || d10[0] === '1') && exp === d10.slice(8, 10);
    return { valid, countryCode: 'BE', detectedKind: 'BE_KBO_BCE', normalizedId: d10, peppolEasScheme: '0208', peppolEndpointId: d10, ...mkXml('0208', d10, `BE${d10}`) };
  }
  // NL BTW (9944) & KvK (0106)
  if (/^NL[0-9]{9}B[0-9]{2}$/.test(compact)) {
    const d9 = compact.slice(2, 11);
    const b2 = compact.slice(12, 14);
    let s11 = 0;
    for (let i = 0; i < 8; i++) s11 += Number(d9[i]) * (9 - i);
    const pass11 = s11 % 11 !== 10 && s11 % 11 === Number(d9[8]);
    const pass97 = BigInt(`2321${d9}11${b2}`) % 97n === 1n;
    return { valid: pass11 || pass97, countryCode: 'NL', detectedKind: 'NL_BTW', normalizedId: compact, peppolEasScheme: '9944', peppolEndpointId: compact, ...mkXml('9944', compact, compact) };
  }
  if (countryHint === 'NL' && /^[0-9]{8}$/.test(compact)) {
    return { valid: !/^0+$/.test(compact), countryCode: 'NL', detectedKind: 'NL_KVK', normalizedId: compact, peppolEasScheme: '0106', peppolEndpointId: compact, ...mkXml('0106', compact) };
  }
  // PL NIP (9945)
  if (/^PL[0-9]{10}$/.test(compact) || /^[1-9][0-9]{9}$/.test(compact)) {
    const d = compact.startsWith('PL') ? compact.slice(2) : compact;
    const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
    let s = 0;
    for (let i = 0; i < 9; i++) s += Number(d[i]) * w[i];
    const rem = s % 11;
    const vat = `PL${d}`;
    return { valid: rem !== 10 && String(rem) === d[9], countryCode: 'PL', detectedKind: 'PL_NIP', normalizedId: d, peppolEasScheme: '9945', peppolEndpointId: vat, ...mkXml('9945', vat, vat) };
  }
  // IT Partita IVA (0211)
  if (/^IT[0-9]{11}$/.test(compact) || /^[0-9]{11}$/.test(compact)) {
    const d = compact.startsWith('IT') ? compact.slice(2) : compact;
    const off = Number(d.slice(7, 10));
    const offOk = (off >= 1 && off <= 100) || off === 120 || off === 121 || off === 888 || off === 999;
    let s = 0;
    for (let i = 0; i < 10; i++) {
      const n = Number(d[i]);
      s += i % 2 === 0 ? n : n * 2 > 9 ? n * 2 - 9 : n * 2;
    }
    const exp = String((10 - (s % 10)) % 10);
    const vat = `IT${d}`;
    return { valid: Number(d.slice(0, 7)) > 0 && offOk && exp === d[10], countryCode: 'IT', detectedKind: 'IT_PARTITA_IVA', normalizedId: d, peppolEasScheme: '0211', peppolEndpointId: vat, ...mkXml('0211', vat, vat) };
  }
  // ES NIF / NIE / CIF (9920)
  const es = compact.startsWith('ES') ? compact.slice(2) : compact;
  if (/^(?:[0-9]{8}|[XYZ][0-9]{7})[A-Z]$/.test(es)) {
    const num = Number(es.slice(0, 8).replace(/^X/, '0').replace(/^Y/, '1').replace(/^Z/, '2'));
    const exp = 'TRWAGMYFPDXBNJZSQVHLCKE'[num % 23];
    const vat = `ES${es}`;
    return { valid: exp === es[8], countryCode: 'ES', detectedKind: 'ES_NIF_CIF', normalizedId: es, peppolEasScheme: '9920', peppolEndpointId: vat, ...mkXml('9920', vat, vat) };
  }
  if (/^[ABCDEFGHJNPQRSUVW][0-9]{7}[0-9A-J]$/.test(es)) {
    let sE = 0;
    let sO = 0;
    for (let i = 0; i < 7; i++) {
      const n = Number(es[1 + i]);
      if (i % 2 === 1) sE += n;
      else sO += Math.floor((n * 2) / 10) + ((n * 2) % 10);
    }
    const d = (10 - ((sE + sO) % 10)) % 10;
    const letCtrl = 'JABCDEFGHI'[d];
    const valid = 'ABEH'.includes(es[0]) ? es[8] === String(d) : 'KPQSNWR'.includes(es[0]) ? es[8] === letCtrl : es[8] === String(d) || es[8] === letCtrl;
    const vat = `ES${es}`;
    return { valid, countryCode: 'ES', detectedKind: 'ES_NIF_CIF', normalizedId: es, peppolEasScheme: '9920', peppolEndpointId: vat, ...mkXml('9920', vat, vat) };
  }
  if (/^[0-9]{9}$/.test(compact)) {
    const valid = !/^0+$/.test(compact) && luhnDigitsValid(compact);
    const tva = `FR${String((12 + 3 * (Number(compact) % 97)) % 97).padStart(2, '0')}${compact}`;
    return { valid, countryCode: 'FR', detectedKind: 'FR_SIREN', normalizedId: compact, peppolEasScheme: '0225', peppolEndpointId: compact, ...mkXml('0225', compact, valid ? tva : undefined) };
  }
  return { valid: false, countryCode: 'EU', detectedKind: 'UNKNOWN', normalizedId: compact, peppolEasScheme: '—', peppolEndpointId: '—' };
}

const TOOLS = [
  {
    name: 'validate_einvoice_xml',
    description:
      'Validate and optionally auto-fix a European EN 16931 electronic invoice XML (German XRechnung 3.0, French Factur-X 1.07, ZUGFeRD 2.3/2.4, Belgian Peppol BIS Billing 3.0 UBL 2.1, Polish KSeF FA(3), Italian FatturaPA 1.2.2 SdI, or Spanish Facturae 3.2.2 FACe) via LevelPDF stateless Edge validator (zero data retention). Returns rule-by-rule Schematron violations and optionally a repaired XML payload.',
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
            'Raw UBL 2.1 Invoice/CreditNote, UN/CEFACT CrossIndustryInvoice (CII), Polish KSeF FA(3), Italian FatturaElettronica 1.2.2, or Spanish Facturae 3.2.2 XML document string to validate against EN 16931 business rules.',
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
      'Compute and format a complete German B2G XRechnung Leitweg-ID (BT-10 buyer reference) with its official 2-digit ISO/IEC 7064 Mod 97-10 check digit from a coarse routing prefix (Grobadressierung) and fine address (Feinadressierung). Runs 100% locally offline in memory with zero network calls.',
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
  {
    name: 'verify_sepa_iban_and_rf',
    description:
      'Validate a European SEPA bank IBAN (ISO 13616 Mod-97 checksum and country length rules across 34 EEA/SEPA states) and optionally generate or verify an ISO 11649 structured Creditor Reference (RF check digits) for automated ERP bank reconciliation. Runs 100% locally offline in Node.js memory with zero network calls.',
    annotations: {
      title: 'Verify SEPA IBAN (Mod-97) & Compute ISO 11649 RF Reference',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['iban'],
      properties: {
        iban: {
          type: 'string',
          description:
            'European SEPA IBAN string to validate via ISO 13616 Modulo-97 (for example "DE89370400440532013000" or "BE68539007547034").',
        },
        invoiceReference: {
          type: 'string',
          description:
            'Optional alphanumeric invoice number (up to 21 characters) to convert into a structured ISO 11649 RF Creditor Reference, or an existing RF... string to verify.',
        },
      },
    },
  },
  {
    name: 'build_sepa_epc_qr_payload',
    description:
      'Generate and validate an official European Payments Council EPC069-12 Version 002 UTF-8 SEPA Credit Transfer QR payload (German GiroCode and European banking QR) from payee name, SEPA IBAN, optional BIC, EUR payable amount, and unstructured or ISO 11649 RF payment reference. Runs 100% locally offline in Node.js memory with zero network calls.',
    annotations: {
      title: 'Build EPC069-12 SEPA GiroCode Payment QR Payload Offline',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['beneficiaryName', 'iban'],
      properties: {
        beneficiaryName: {
          type: 'string',
          description: 'Payee / supplier legal name (1 to 70 characters, EPC069-12 Line 6).',
        },
        iban: {
          type: 'string',
          description: 'Beneficiary SEPA IBAN validated via ISO 13616 Modulo-97 (EPC069-12 Line 7).',
        },
        bic: {
          type: 'string',
          description: 'Optional 8- or 11-character BIC/SWIFT code (optional within EEA under EPC069-12 v002).',
        },
        amountEur: {
          type: 'number',
          description: 'Optional settlement amount in EUR between 0.01 and 999999999.99 (formatted as EUR123.45 on Line 8).',
        },
        remittanceText: {
          type: 'string',
          description: 'Optional unstructured invoice/remittance text up to 140 characters (EPC069-12 Line 11; ignored when creditorReferenceRf is set).',
        },
        creditorReferenceRf: {
          type: 'string',
          description: 'Optional structured ISO 11649 RF Creditor Reference (placed exclusively on EPC069-12 Line 10).',
        },
      },
    },
  },
  {
    name: 'verify_eu_vat_and_peppol_id',
    description:
      'Mathematically verify European VAT IDs and national enterprise numbers offline across 9 countries (French 14-digit SIRET & 9-digit SIREN Luhn + FR TVA Mod-97, Belgian 10-digit KBO/BCE Mod-97 & Peppol EAS 0208 without BE prefix, German USt-IdNr. ISO 7064 Mod 11,10 & B2G Leitweg-ID 0204, Polish NIP Mod-11, Italian Partita IVA Luhn, Spanish NIF/NIE/CIF, Dutch BTW/KvK, Austrian ATU, Swiss CHE MWST) and generate ready-to-paste Peppol UBL & Factur-X CII XML routing tags with zero network calls.',
    annotations: {
      title: 'Verify 9-Country EU VAT / SIRET / KBO / NIP Checksum & Peppol EAS Offline',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['identifier'],
      properties: {
        identifier: {
          type: 'string',
          description:
            'EU VAT number or national enterprise ID (e.g. "BE0403170701", "73282932000074", "FR44732829320", "DE136695976", "PL5261040828", "IT00743110157", "ESB12345674", "CHE-116.281.710").',
        },
        countryHint: {
          type: 'string',
          enum: ['AUTO', 'DE', 'FR', 'BE', 'NL', 'PL', 'IT', 'ES', 'AT', 'CH'],
          default: 'AUTO',
          description: 'Optional ISO country hint (useful for bare 8-digit Dutch KvK numbers).',
        },
      },
    },
  },
  {
    name: 'export_einvoice_to_datev_fec',
    description:
      'Convert 1 to 50 European EN 16931, KSeF, FatturaPA, or Facturae e-invoice XML strings into an official German DATEV EXTF v700 Buchungsstapel CSV (SKR03/SKR04 with BU keys), balanced 18-column French DGFiP FEC (PCG), or Universal ERP Double-Entry Journal CSV.',
    annotations: {
      title: 'Export E-Invoices to DATEV EXTF v700, French FEC & ERP Accounting CSV',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['xmlList'],
      properties: {
        xmlList: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of 1 to 50 raw EN 16931 / KSeF / FatturaPA / Facturae XML strings.',
        },
        format: {
          type: 'string',
          enum: ['datev-extf', 'french-fec', 'erp-csv'],
          default: 'datev-extf',
          description: 'Target accounting ledger export format.',
        },
        chart: {
          type: 'string',
          enum: ['SKR03', 'SKR04'],
          default: 'SKR03',
          description: 'German standard chart of accounts (for DATEV EXTF).',
        },
        direction: {
          type: 'string',
          enum: ['AP_INBOUND', 'AR_OUTBOUND'],
          default: 'AP_INBOUND',
          description: 'Accounts Payable (inbound) or Accounts Receivable (outbound).',
        },
        consultantNumber: { type: 'string', description: 'Optional DATEV Beraternummer (4-7 digits).' },
        clientNumber: { type: 'string', description: 'Optional DATEV Mandantennummer (1-5 digits).' },
      },
    },
  },
  {
    name: 'generate_sepa_pain001_batch_xml',
    description:
      'Generate an ISO 20022 SEPA Credit Transfer bank batch payment XML (pain.001.001.09 EPC 2026 structured address or legacy pain.001.001.03) from 1 to 50 EUR e-invoice XML strings with automatic credit-note (381), non-EUR, and invalid-IBAN quarantine.',
    annotations: {
      title: 'Generate ISO 20022 SEPA pain.001.001.03/.09 Bank Batch Payment XML',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['xmlList', 'debtorName', 'debtorIban'],
      properties: {
        xmlList: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of 1 to 50 supplier e-invoice XML strings.',
        },
        debtorName: { type: 'string', description: 'Paying company legal name (up to 70 chars).' },
        debtorIban: { type: 'string', description: 'Paying company SEPA IBAN (validated via Mod-97).' },
        debtorBic: { type: 'string', description: 'Optional 8/11-char debtor bank BIC/SWIFT.' },
        executionDate: { type: 'string', description: 'Requested execution date YYYY-MM-DD.' },
        version: {
          type: 'string',
          enum: ['pain.001.001.09', 'pain.001.001.03'],
          default: 'pain.001.001.09',
          description: 'ISO 20022 SEPA Credit Transfer schema version.',
        },
        batchBooking: {
          type: 'boolean',
          default: true,
          description: 'True for consolidated batch debit on bank statement (<BtchBookg>).',
        },
      },
    },
  },
  {
    name: 'reconcile_camt053_bank_statement',
    description:
      'Parse an ISO 20022 camt.053, camt.052, or camt.054 XML bank statement (SWIFT MT940 replacement) into structured JSON + Excel/DATEV CSV, and optionally auto-reconcile PAID, PARTIAL, and UNPAID status against 1 to 50 e-invoice XMLs.',
    annotations: {
      title: 'Parse ISO 20022 camt.053 Bank Statement XML & Auto-Reconcile E-Invoices',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['camtXml'],
      properties: {
        camtXml: {
          type: 'string',
          description: 'Raw ISO 20022 camt.053, camt.052, or camt.054 XML bank statement string.',
        },
        invoiceXmlList: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional array of EN 16931 / KSeF / FatturaPA / Facturae XMLs to reconcile.',
        },
        csvFormat: {
          type: 'string',
          enum: ['excel-csv', 'datev-bank-csv'],
          default: 'excel-csv',
          description: 'CSV export format returned alongside JSON.',
        },
      },
    },
  },
  {
    name: 'generate_einvoice_credit_note',
    description:
      'Generate a 100% Schematron-valid European EN 16931 Credit Note / Stornorechnung / Facture d’Avoir (UNTDID 1001 TypeCode 381 / UBL <CreditNote> or CII 381, plus optional ISO 19005-3 PDF/A-3b base64) from any existing EN 16931, KSeF, FatturaPA, or Facturae XML invoice with automatic BT-25 (Preceding Invoice Reference) and BT-26 (Preceding Invoice Issue Date) linkage.',
    annotations: {
      title: 'Generate EN 16931 381 Credit Note / Stornorechnung / Facture d’Avoir from Invoice XML',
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
          description: 'Original source e-invoice XML string (UBL, CII, KSeF, FatturaPA, or Facturae).',
        },
        mode: {
          type: 'string',
          enum: ['FULL_CANCELLATION', 'PARTIAL_ADJUSTMENT'],
          default: 'FULL_CANCELLATION',
          description: '100% full cancellation (Storno) or partial line-level credit.',
        },
        creditNoteNumber: {
          type: 'string',
          description: 'Optional custom Credit Note number (BT-1, defaults to CN-<OriginalNumber>).',
        },
        issueDate: {
          type: 'string',
          description: 'Optional Credit Note issue date YYYY-MM-DD (BT-2).',
        },
        reasonCode: {
          type: 'string',
          enum: ['CANCELLATION', 'GOODS_RETURN', 'PRICE_ADJUSTMENT', 'VOLUME_REBATE', 'DUPLICATE_INVOICE'],
          default: 'CANCELLATION',
          description: 'Statutory credit reason recorded in BT-22.',
        },
        targetProfile: {
          type: 'string',
          enum: ['XRECHNUNG_3_0_UBL', 'PEPPOL_BIS_3_0', 'FACTURX_EN16931', 'ZUGFERD_EN16931', 'XRECHNUNG_3_0_CII'],
          description: 'Optional target EN 16931 profile (defaults to matching source profile).',
        },
        includePdfA3b: {
          type: 'boolean',
          default: false,
          description: 'Set true to also return an ISO 19005-3 Factur-X / ZUGFeRD PDF/A-3b base64 hybrid credit note.',
        },
      },
    },
  },
  {
    name: 'summarize_eu_vat_and_gobd_manifest',
    description:
      'Aggregate 1 to 100 European EN 16931, KSeF, FatturaPA, or Facturae e-invoices (automatically netting TypeCode 381 credit notes) into statutory EU VAT return boxes (German ELSTER UStVA Kz 81/86/41/46/66/83, French TVA CA3, Dutch BTW 1a-5g, Belgian Intervat, Polish JPK_V7M, Spanish Modelo 303, Italian LIPE), intra-EU EC Sales Lists (ZM / ICP / Modelo 349), duplicate/compliance anomaly checks, German GoBD / GDPdU Z3 index.xml, and SHA-256 document integrity hashes.',
    annotations: {
      title: 'Calculate EU VAT Return Boxes (UStVA/CA3/BTW/ZM) & GoBD GDPdU SHA-256 Manifest',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['xmlList'],
      properties: {
        xmlList: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of 1 to 100 raw EN 16931 / KSeF / FatturaPA / Facturae XML strings (380 invoices & 381 credit notes).',
        },
        jurisdiction: {
          type: 'string',
          enum: [
            'DE_USTVA',
            'FR_CA3',
            'NL_BTW',
            'BE_INTERVAT',
            'PL_JPK_V7M',
            'ES_MODELO_303',
            'IT_LIQUIDAZIONE_IVA',
          ],
          default: 'DE_USTVA',
          description: 'Target statutory European VAT return jurisdiction.',
        },
        companyVatId: {
          type: 'string',
          description: 'Optional own company EU VAT ID (auto-splits Outbound AR sales vs Inbound AP purchases).',
        },
        defaultDirection: {
          type: 'string',
          enum: ['AR_OUTBOUND', 'AP_INBOUND'],
          default: 'AR_OUTBOUND',
          description: 'Fallback ledger direction when companyVatId is not provided.',
        },
        periodLabel: {
          type: 'string',
          description: 'Optional archive/tax period label (e.g. "2026-Q4" or "2026-12").',
        },
      },
    },
  },
  {
    name: 'generate_sepa_pain008_direct_debit_xml',
    description:
      'Generate an ISO 20022 SEPA Direct Debit CustomerDirectDebitInitiation batch XML (pain.008.001.08 EPC current or legacy pain.008.001.02, SDD CORE or B2B) from 1 to 100 outbound AR EN 16931 e-invoice XML strings (BG-19: BT-89 Mandate ID, BT-90 Creditor ID, BT-91 Debtor IBAN) or a semicolon/comma Direct Debit CSV table—with EPC058-16 Creditor ID ISO 7064 Mod 97-10 checksum verification, SequenceType (FRST/RCUR/OOFF/FNAL) <PmtInf> grouping, and optional 7-language A4 SEPA Direct Debit Mandate PDF (base64).',
    annotations: {
      title: 'Generate ISO 20022 SEPA pain.008 Direct Debit XML (CORE/B2B) & Mandate PDF',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['creditorName', 'creditorIban', 'creditorIdentifier'],
      properties: {
        xmlList: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Optional array of 1 to 100 outbound AR EN 16931 e-invoice XML strings carrying BG-19 direct debit tags (BT-89, BT-91). Provide either xmlList or csvText.',
        },
        csvText: {
          type: 'string',
          description:
            'Optional semicolon/comma CSV table with columns DebtorName;DebtorIBAN;MandateId;SignatureDate(YYYY-MM-DD);AmountEUR;Remittance;SequenceType(RCUR/FRST/OOFF/FNAL). Provide either xmlList or csvText.',
        },
        creditorName: {
          type: 'string',
          description: 'Creditor / payee legal name (up to 70 chars).',
        },
        creditorIban: {
          type: 'string',
          description: 'Creditor SEPA collection IBAN (validated via ISO 13616 Mod-97).',
        },
        creditorBic: {
          type: 'string',
          description: 'Optional 8/11-char Creditor bank BIC/SWIFT.',
        },
        creditorIdentifier: {
          type: 'string',
          description:
            'SEPA Creditor Identifier / Gläubiger-ID / ICS (BT-90, e.g. "DE98ZZZ09999999999"), validated via EPC058-16 ISO 7064 Mod 97-10.',
        },
        collectionDate: {
          type: 'string',
          description: 'Requested collection date YYYY-MM-DD (<ReqdColltnDt>).',
        },
        localInstrument: {
          type: 'string',
          enum: ['CORE', 'B2B'],
          default: 'CORE',
          description: 'SEPA Direct Debit scheme: CORE (standard 8-week refund) or B2B (business-only final).',
        },
        defaultSequenceType: {
          type: 'string',
          enum: ['RCUR', 'FRST', 'OOFF', 'FNAL'],
          default: 'RCUR',
          description: 'Fallback sequence type when not specified per row.',
        },
        version: {
          type: 'string',
          enum: ['pain.008.001.08', 'pain.008.001.02'],
          default: 'pain.008.001.08',
          description: 'ISO 20022 SEPA Direct Debit XML schema version.',
        },
        batchBooking: {
          type: 'boolean',
          default: true,
          description: 'True for consolidated batch credit on bank statement (<BtchBookg>).',
        },
        includeMandatePdfBase64: {
          type: 'boolean',
          default: false,
          description: 'Set true to also generate a 1-page A4 statutory EPC SEPA Direct Debit Mandate PDF (base64).',
        },
        mandateLocale: {
          type: 'string',
          enum: ['en', 'de', 'fr', 'nl', 'pl', 'es', 'it'],
          default: 'en',
          description: 'Language for the optional A4 SEPA Direct Debit Mandate PDF.',
        },
      },
    },
  },
  {
    name: 'calculate_eu_late_payment_dunning',
    description:
      'Calculate statutory EU B2B commercial late-payment default interest (Directive 2011/7/EU ACT/365: DE § 288 BGB +9% + €40, FR Art. L441-10 +10% + €40, NL Art. 6:119a BW, BE Wet 02/08/2002, ES Ley 3/2004, IT D.Lgs. 231/2002, PL Ustawa + €40/170 PLN), overdue AR aging buckets, EPC069-12 SEPA GiroCode QR payloads, and optional 3-stage 7-language A4 Dunning Notice PDF (base64) from 1 to 100 overdue EN 16931 e-invoice XML strings or an overdue AR CSV table via LevelPDF stateless Edge API.',
    annotations: {
      title: 'Calculate EU 2011/7/EU B2B Late-Payment Interest & 3-Stage Dunning PDF + SEPA QR',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        xmlList: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Optional array of 1 to 100 overdue EN 16931 / FatturaPA / Facturae / KSeF e-invoice XML strings. Provide either xmlList or csvText.',
        },
        csvText: {
          type: 'string',
          description:
            'Optional semicolon/comma AR aging CSV with columns invoice_number;debtor_name;due_date;open_amount;paid_amount;currency;creditor_name;creditor_iban. Provide either xmlList or csvText.',
        },
        jurisdiction: {
          type: 'string',
          enum: ['DE', 'FR', 'NL', 'BE', 'ES', 'IT', 'PL'],
          default: 'DE',
          description: 'EU national late-payment statutory regime (transposing Directive 2011/7/EU).',
        },
        stage: {
          type: 'string',
          enum: ['STAGE_1_REMINDER', 'STAGE_2_FORMAL', 'STAGE_3_FINAL'],
          default: 'STAGE_2_FORMAL',
          description:
            'Escalation tier: STAGE_1_REMINDER (courtesy, 0€ fees by default), STAGE_2_FORMAL (statutory interest + €40 flat fee), or STAGE_3_FINAL (final pre-legal notice).',
        },
        calculationDate: {
          type: 'string',
          description: 'Interest accrual cutoff date YYYY-MM-DD (defaults to today).',
        },
        paymentDeadlineDays: {
          type: 'number',
          description: 'Days from calculationDate for the new binding payment deadline (default 7, or 5 on STAGE_3_FINAL).',
        },
        annualInterestRatePct: {
          type: 'number',
          description: 'Optional override for annual statutory default interest rate (% p.a.).',
        },
        applyInterest: {
          type: 'boolean',
          description: 'Optional override to charge or waive ACT/365 default interest.',
        },
        applyFlatFee: {
          type: 'boolean',
          description: 'Optional override to charge or waive the €40 (170 PLN) statutory recovery fee.',
        },
        creditorNameOverride: {
          type: 'string',
          description: 'Optional override for Creditor beneficiary name.',
        },
        creditorIbanOverride: {
          type: 'string',
          description: 'Optional override for Creditor SEPA IBAN (used in EPC069-12 GiroCode QR).',
        },
        creditorBicOverride: {
          type: 'string',
          description: 'Optional override for Creditor BIC/SWIFT.',
        },
        includeNotYetOverdue: {
          type: 'boolean',
          default: false,
          description: 'Include invoices whose due date has not yet passed.',
        },
        includeFirstNoticePdfBase64: {
          type: 'boolean',
          default: false,
          description: 'Set true to render a 1-page A4 Dunning Notice PDF with vector EPC069-12 SEPA GiroCode QR (base64) for the first ready overdue row.',
        },
        pdfLanguage: {
          type: 'string',
          enum: ['en', 'de', 'fr', 'nl', 'pl', 'es', 'it'],
          default: 'en',
          description: 'Language for the optional A4 Dunning Notice PDF.',
        },
      },
    },
  },
  {
    name: 'batch_validate_and_render_einvoices',
    description:
      'Batch-validate, auto-repair (EN 16931 BR-CO-10..16 cent rounding, currency attributes, and German KoSIT BR-DE-18 #SKONTO# trailing newline syntax), and optionally render 1 to 100 European e-invoices (Peppol BIS 3.0 UBL, XRechnung 3.0.2, Factur-X 1.07 / ZUGFeRD 2.4, KSeF FA(3), FatturaPA, Facturae) into readable A4 PDFs (with SEPA GiroCode QR) or archival ISO 19005-3 PDF/A-3b hybrids packaged in a single .ZIP with a signed Vector-QR Batch Compliance Certificate.',
    annotations: {
      title: 'Batch-Validate, Auto-Fix & Render 1–100 EU E-Invoice XMLs to A4 PDF (.ZIP)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['xmlList'],
      properties: {
        xmlList: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of 1 to 100 raw UBL 2.1, UN/CEFACT CII, KSeF FA(3), FatturaPA, or Facturae XML strings.',
        },
        autoFix: {
          type: 'boolean',
          default: true,
          description: 'Automatically repair deterministic cent-rounding drift and KoSIT BR-DE-18 #SKONTO# formatting.',
        },
        mode: {
          type: 'string',
          enum: ['readable-a4-pdf', 'facturx-pdfa3b-hybrid', 'repaired-xml-only'],
          default: 'readable-a4-pdf',
          description: 'Output packaging mode when includeZipBase64 is true.',
        },
        includeZipBase64: {
          type: 'boolean',
          default: false,
          description: 'Set true to return a base64-encoded .ZIP archive containing rendered PDFs, repaired XMLs, CSV summary, and Batch Compliance Certificate PDF.',
        },
      },
    },
  },
];

const RESOURCES = [
  {
    uri: 'einvoice://standards/eu-mandates-2026-2027',
    name: 'European B2B E-Invoicing Mandate Timeline (2026-2027)',
    description:
      'Statutory B2B and B2G e-invoicing cutoffs, required XML/PDF-A3 profiles, and routing identifiers across Belgium, Poland, France, Germany, Italy, and Spain.',
    mimeType: 'application/json',
  },
  {
    uri: 'einvoice://rules/en16931-core-formulas',
    name: 'EN 16931 Core Monetary & VAT Schematron Rules',
    description:
      'Reference equations for BR-CO-10..16 cent-exact summations, BR-AE Reverse Charge, BR-IC Intra-EU Supply, BR-E VAT Exemption, and ISO 19005-3 PDF/A-3b Factur-X metadata.',
    mimeType: 'application/json',
  },
];

const PROMPTS = [
  {
    name: 'audit-eu-einvoice',
    description:
      'Validate an XRechnung, Factur-X, ZUGFeRD, Peppol UBL, FatturaPA, Facturae, or KSeF XML invoice against EN 16931 rules and explain how to fix any violations.',
    arguments: [
      {
        name: 'xml',
        description: 'Raw UBL 2.1, UN/CEFACT CII, FatturaPA, Facturae, or KSeF FA(3) XML string to audit.',
        required: true,
      },
    ],
  },
  {
    name: 'convert-stripe-to-xrechnung',
    description:
      'Convert a Stripe Invoice JSON payload into a compliant German XRechnung 3.0 UBL or French Factur-X 1.07 PDF/A-3b document.',
    arguments: [
      {
        name: 'stripeJson',
        description: 'Raw JSON string of the Stripe invoice object.',
        required: true,
      },
    ],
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
        capabilities: { tools: {}, prompts: {}, resources: {} },
        serverInfo: { name: 'levelpdf-mcp', version: '3.0.0' },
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
    return { jsonrpc: '2.0', id, result: { resources: RESOURCES } };
  }

  if (method === 'resources/read') {
    const uri = params?.uri;
    if (uri === 'einvoice://standards/eu-mandates-2026-2027') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(
                {
                  mandates: [
                    { country: 'IT', effective: '2019-01-01', profile: 'FatturaPA 1.2.2 (SdI)', gateway: 'Sistema di Interscambio' },
                    { country: 'BE', effective: '2026-01-01', profile: 'Peppol BIS 3.0 UBL', endpointScheme: '0208 (KBO/BCE)' },
                    { country: 'PL', effective: '2026-02-01', profile: 'KSeF 2.0 FA(3) XML', identifier: 'NIP' },
                    { country: 'FR', effective: '2026-09-01', profile: 'Factur-X 1.07 PDF/A-3b / UBL / CII', gateway: 'Chorus Pro / PDP' },
                    { country: 'DE', effective: '2027-01-01', profile: 'XRechnung 3.0 / ZUGFeRD 2.4 PDF/A-3b', note: '>800k EUR B2B emission (§ 27 Abs. 38 UStG); reception mandatory since 2025-01-01' },
                  ],
                },
                null,
                2,
              ),
            },
          ],
        },
      };
    }
    if (uri === 'einvoice://rules/en16931-core-formulas') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(
                {
                  formulas: {
                    'BR-CO-10': 'BT-106 = Sum(BT-131 line net amounts)',
                    'BR-CO-13': 'BT-109 = BT-106 - BT-107 (allowances) + BT-108 (charges)',
                    'BR-CO-14': 'BT-110 = Sum(BT-117 BG-23 VAT category tax amounts)',
                    'BR-CO-15': 'BT-112 = BT-109 + BT-110',
                    'BR-AE': 'Reverse Charge requires Category AE, 0% rate, BT-31 Seller VAT, BT-48 Buyer VAT, and VATEX-EU-AE',
                    'BR-IC': 'Intra-Community Supply requires Category K, 0% rate, both EU VAT IDs, BT-72 Delivery Date & BT-80 Country',
                    'BR-E': 'VAT Exempt requires Category E, 0% rate, and BT-120 ExemptionReason',
                  },
                },
                null,
                2,
              ),
            },
          ],
        },
      };
    }
    return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown resource URI: ${uri}` } };
  }

  if (method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: PROMPTS } };
  }

  if (method === 'prompts/get') {
    const name = params?.name;
    const args = params?.arguments || {};
    if (name === 'audit-eu-einvoice') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          description: 'EN 16931 compliance audit prompt',
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Call validate_einvoice_xml with autoFix=true on the following XML invoice and summarize all detected EN 16931 rules and fixes:\n\n${args.xml || ''}`,
              },
            },
          ],
        },
      };
    }
    if (name === 'convert-stripe-to-xrechnung') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          description: 'Stripe Invoice to XRechnung conversion prompt',
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: `Call bridge_stripe_to_einvoice with outputFormat="xrechnung-ubl" for this Stripe invoice JSON and verify EN 16931 compliance:\n\n${args.stripeJson || '{}'}`,
              },
            },
          ],
        },
      };
    }
    return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown prompt: ${name}` } };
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

      if (toolName === 'verify_sepa_iban_and_rf') {
        const ibanCheck = validateSepaIbanLocal(args.iban);
        const rf = args.invoiceReference ? computeIso11649RfReference(args.invoiceReference) : null;
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify({ iban: ibanCheck, iso11649CreditorReference: rf }, null, 2),
              },
            ],
          },
        };
      }

      if (toolName === 'build_sepa_epc_qr_payload') {
        const epc = buildEpcSepaPayloadLocal(args);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            isError: !epc.valid,
            content: [{ type: 'text', text: JSON.stringify(epc, null, 2) }],
          },
        };
      }

      if (toolName === 'verify_eu_vat_and_peppol_id') {
        const check = verifyEuTaxAndPeppolIdLocal(args.identifier, args.countryHint || 'AUTO');
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(check, null, 2) }],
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

      if (toolName === 'export_einvoice_to_datev_fec') {
        const res = await fetch(`${API_BASE}/api/v1/export/accounting`, {
          method: 'POST',
          headers,
          body: JSON.stringify(args),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      if (toolName === 'generate_sepa_pain001_batch_xml') {
        const res = await fetch(`${API_BASE}/api/v1/export/sepa-pain001`, {
          method: 'POST',
          headers,
          body: JSON.stringify(args),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      if (toolName === 'reconcile_camt053_bank_statement') {
        const res = await fetch(`${API_BASE}/api/v1/reconcile/camt053`, {
          method: 'POST',
          headers,
          body: JSON.stringify(args),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      if (toolName === 'generate_einvoice_credit_note') {
        const res = await fetch(`${API_BASE}/api/v1/credit-note`, {
          method: 'POST',
          headers,
          body: JSON.stringify(args),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      if (toolName === 'summarize_eu_vat_and_gobd_manifest') {
        const res = await fetch(`${API_BASE}/api/v1/vat-gobd-summary`, {
          method: 'POST',
          headers,
          body: JSON.stringify(args),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      if (toolName === 'generate_sepa_pain008_direct_debit_xml') {
        const res = await fetch(`${API_BASE}/api/v1/export/sepa-pain008`, {
          method: 'POST',
          headers,
          body: JSON.stringify(args),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      if (toolName === 'calculate_eu_late_payment_dunning') {
        const res = await fetch(`${API_BASE}/api/v1/dunning/calculate`, {
          method: 'POST',
          headers,
          body: JSON.stringify(args),
        });
        const data = await res.json();
        return {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
        };
      }

      if (toolName === 'batch_validate_and_render_einvoices') {
        const res = await fetch(`${API_BASE}/api/v1/batch/xml-to-pdf`, {
          method: 'POST',
          headers,
          body: JSON.stringify(args),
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
