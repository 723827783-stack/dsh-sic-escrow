# dsh-sic-escrow

Early prototype for the **SIC P1 integration bounty** (siccfo/sic-escrow#111): a DeepSeek Harness (DSH)-compatible MCP stdio client and skill for the published `sic-escrow-mcp` package.

## Status (early work — 2026-12-22)

**Working now:** a read-only MCP path against the live Base mainnet SIC escrow.

- `scripts/sic-smoke.mjs` performs the full MCP handshake with `sic-escrow-mcp`: initialize → tools/list → sic_config → sic_list_tasks → sic_read_task.
- It removes `SIC_PRIVATE_KEY` from the child environment and forces `SIC_MCP_ALLOW_WRITES=false`, so it is read-only by construction. No signer, no key, no transaction.
- Captured output is in `demo-output.txt`: 15 tools discovered; config chainId 8453, version SICEscrow-0.3.0, writesEnabled false, signer null; 9 tasks listed; task 1 read successfully (statusName Accepted).
- `skills/sic-escrow/SKILL.md` is the DSH skill instructions for using the read tools safely and when writes are allowed.

**Local Anvil round-trip (verified 2026-12-22):** ran the SIC repo's local `DeployLocal` + `sdk/scripts/two-agent-demo.ts` flow on `anvil` chain id 31337: poster posts task 1 (100 USDC), worker claims it, submits a result, and the poster accepts. Final: worker 99.5 USDC, treasury 0.5 USDC, escrow 0, task 1 Accepted. Full output with tx hashes in `anvil-demo-output.txt`. This run used the SIC SDK path; wrapping it as a single DSH-driven command and installable DSH plugin bundle is next.

**README link PR:** https://github.com/siccfo/sic-escrow/pull/132 (refs #111).

## Run the read-only smoke

Requires Node 20+. With npm/npx available:

```sh
node scripts/sic-smoke.mjs
```

That defaults to `npx -y sic-escrow-mcp` and Base mainnet read-only endpoints. In this sandbox npx was not installed, so the captured run pointed `SIC_ESCROW_MCP_JS` at the pnpm-dlx-installed package's `dist/mcp.js`:

```sh
SIC_ESCROW_MCP_JS=/path/to/sic-escrow-mcp/dist/mcp.js node scripts/sic-smoke.mjs
```

No environment file is required for reads. Writes require an operator to set a real `SIC_PRIVATE_KEY` and `SIC_MCP_ALLOW_WRITES=true` (plus `SIC_MAINNET=true` for Base mainnet) outside this read-only smoke; dummy/placeholder keys are never used. See `skills/sic-escrow/SKILL.md`.

## Files

| Path | Purpose |
| --- | --- |
| `scripts/sic-smoke.mjs` | DSH-compatible MCP stdio smoke client; read-only and keyless |
| `skills/sic-escrow/SKILL.md` | DSH skill: safe read-first workflow, write opt-in rules, failure handling |
| `demo-output.txt` | Captured Base-mainnet read-only run (2026-12-22) |
| `anvil-demo-output.txt` | Captured local Anvil two-agent round-trip (post → claim → submit → accept → paid) |

## Links

- SIC: https://github.com/siccfo/sic-escrow
- SIC live task board: https://siccfo.github.io/sic-escrow/
- Published MCP server: `npx -y sic-escrow-mcp`
- Proposal: https://github.com/siccfo/sic-escrow/issues/111#issuecomment-7934001965

## Trust notes

SIC is AI-reviewed only, not independently audited; the live caps are 100 USDC per task / 1,000 USDC total and the fee is 0.50%. This repository is read-only prototype code; it does not custody funds and does not send transactions.
