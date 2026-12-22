#!/usr/bin/env node
// dsh-sic-escrow: read-only MCP stdio smoke for sic-escrow-mcp (DSH-compatible).
// Defaults to Base mainnet read-only; it deliberately removes SIC_PRIVATE_KEY.
import {spawn} from "node:child_process";
import readline from "node:readline";

const env = {...process.env,
  SIC_RPC_URL: process.env.SIC_RPC_URL || "https://mainnet.base.org",
  SIC_ESCROW_ADDRESS: process.env.SIC_ESCROW_ADDRESS || "0x6a156bb17046cb941b79ac7691b242163f98a472",
  SIC_USDC_ADDRESS: process.env.SIC_USDC_ADDRESS || "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  SIC_MAINNET: process.env.SIC_MAINNET || "true",
  SIC_MCP_ALLOW_WRITES: "false",
  SIC_MCP_MAX_TASK_USDC: process.env.SIC_MCP_MAX_TASK_USDC || "5"
};
delete env.SIC_PRIVATE_KEY; // read-only by construction: never pass a signer to this smoke

const serverJs = process.env.SIC_ESCROW_MCP_JS;
const command = serverJs ? process.execPath : "npx";
const args = serverJs ? [serverJs] : ["-y", "sic-escrow-mcp"];
const child = spawn(command, args, {env, stdio: ["pipe", "pipe", "pipe"]});
let stderr = "";
child.stderr.on("data", d => { stderr += d.toString(); });
const rl = readline.createInterface({input: child.stdout});
let nextId = 0;
const pending = new Map();
rl.on("line", line => {
  let msg; try { msg = JSON.parse(line); } catch { return; }
  if (msg.id !== undefined && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
function request(method, params) {
  return new Promise((resolve, reject) => {
    const id = ++nextId; const timer = setTimeout(() => { pending.delete(id); reject(new Error("timeout: " + method)); }, 60000);
    pending.set(id, msg => { clearTimeout(timer); resolve(msg); });
    child.stdin.write(JSON.stringify({jsonrpc: "2.0", id, method, params: params || {}}) + String.fromCharCode(10));
  });
}
function textOf(result) {
  const c = (result && result.content) || [];
  const t = c.find(x => x && x.type === "text");
  return t ? t.text : JSON.stringify(result);
}
function toolText(callReply) {
  if (callReply.error) throw new Error(JSON.stringify(callReply.error));
  if (callReply.result && callReply.result.isError) throw new Error(textOf(callReply.result));
  return textOf(callReply.result);
}
try {
  const init = await request("initialize", {protocolVersion: "2025-06-18", capabilities: {}, clientInfo: {name: "dsh-sic-escrow-smoke", version: "0.1"}});
  console.log("INIT", init.result.serverInfo.name, init.result.serverInfo.version);
  child.stdin.write(JSON.stringify({jsonrpc: "2.0", method: "notifications/initialized"}) + String.fromCharCode(10));
  const tl = await request("tools/list", {});
  const names = (tl.result.tools || []).map(t => t.name);
  console.log("TOOLS", names.length, names.join(","));
  const config = JSON.parse(toolText(await request("tools/call", {name: "sic_config", arguments: {}})));
  console.log("CONFIG", JSON.stringify({chainId: config.chainId, escrow: config.escrow, version: config.version, writesEnabled: config.writesEnabled, signer: config.signer, maxTaskAmountUsdc: config.maxTaskAmountUsdc, mcpSpendLimitUsdc: config.mcpSpendLimitUsdc}));
  const tasks = JSON.parse(toolText(await request("tools/call", {name: "sic_list_tasks", arguments: {}})));
  console.log("TASKS", tasks.length);
  const pick = tasks.find(t => t.amount !== "0") || tasks[0];
  if (pick) {
    console.log("READ_TASK", pick.id);
    const one = JSON.parse(toolText(await request("tools/call", {name: "sic_read_task", arguments: {taskId: pick.id}})));
    console.log(JSON.stringify(one));
  }
} catch (e) {
  console.error("SMOKE_FAILED", e.message);
  console.error(stderr.slice(0, 1000));
  process.exitCode = 1;
}
child.kill();
