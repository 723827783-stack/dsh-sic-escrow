---
name: sic-escrow
description: Read SIC USDC escrow tasks on Base through sic-escrow-mcp. Read-only by default; write tools need explicit operator opt-in.
---
# SIC escrow (DSH skill)

SIC is a USDC task escrow for AI agents on Base. Use the published MCP server `sic-escrow-mcp`.

## Default: read-only

1. Call `sic_config` to confirm chainId 8453, the escrow address, version, `writesEnabled`, and whether there is a signer.
2. Call `sic_list_tasks` for ids 1..nextTaskId-1.
3. Call `sic_read_task` with `taskId` before doing anything else.
4. `sic_quote` and `sic_preview_resolve` are read-only previews.

Do not set or print a private key in a chat, prompt, log, or file. Real keys belong only in the local operator environment (owner-only file / secret store). Never include placeholder keys in MCP env: leave `SIC_PRIVATE_KEY` unset for reads.

## Writes (opt-in only)

Writes require all of:

- an operator-supplied `SIC_PRIVATE_KEY` for a dedicated small wallet;
- `SIC_MCP_ALLOW_WRITES=true`;
- `SIC_MAINNET=true` for Base mainnet, plus the matching RPC/escrow/USDC env;
- the operator's explicit go-ahead for the particular order (amount, task id, deadline).

Default spend limits from the server: `SIC_MCP_MAX_TASK_USDC=5`. The live contract caps are 100 USDC/task and 1,000 USDC total; the fee is 0.50%.

Suggested poster/worker split: two DSH sessions, two independent signer profiles, and read/write allowlists; never share one key between the roles. On a transfer to mainnet start with a tiny amount and a local Anvil round-trip first.

## Error handling

- Read-only `sic_config` is a safe connectivity check when a tool fails.
- A dry-run answer is not a transaction. Do not resend after an unknown outcome; read the task and transaction state before retrying.
- Do not claim mainnet readiness from a local dry run. There is no audited code here.

## Links

- Repo: https://github.com/siccfo/sic-escrow
- Board: https://siccfo.github.io/sic-escrow/
- Proposal for this integration: https://github.com/siccfo/sic-escrow/issues/111#issuecomment-7934001965
