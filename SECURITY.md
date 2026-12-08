# Security Policy

## Zero-Data-Retention Architecture

`levelpdf-mcp` uses zero third-party npm dependencies (pure Node.js built-ins) and runs as an unprivileged `node` user inside its Docker container.

- `compute_german_leitweg_id` executes 100% locally in process memory with zero network egress.
- `validate_einvoice_xml` and `bridge_stripe_to_einvoice` communicate over TLS (`HTTPS`) with the stateless Cloudflare Edge worker at `https://levelpdf.com`, which processes payloads in ephemeral V8 isolate memory with **zero database persistence** (`X-Zero-Retention: true`).

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 2.1.x   | Yes       |
| 2.0.x   | Yes       |

## Reporting a Vulnerability

Please report security issues privately via email to **compliance@levelpdf.com** rather than opening a public issue. We acknowledge all vulnerability reports within 24 hours.
