import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { test } from "node:test";
import packageInfo from "../package.json" with { type: "json" };

test("Nerve serves MCP over stdio", { timeout: 10_000 }, async (t) => {
  const binary = process.env.NERVE_TEST_BINARY;
  const child = spawn(binary || process.execPath, binary ? [] : ["dist/index.js"], {
    stdio: ["pipe", "pipe", "inherit"],
  });
  t.after(() => child.kill());
  const exited = once(child, "close");
  exited.catch(() => {});
  const lines = createInterface({ input: child.stdout });
  const responses = lines[Symbol.asyncIterator]();

  function send(message) {
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
  }

  async function receive(id) {
    const { value, done } = await responses.next();
    assert.equal(done, false, "MCP stdout closed before replying");
    const response = JSON.parse(value);
    assert.equal(response.jsonrpc, "2.0");
    assert.equal(response.id, id);
    assert.equal(response.error, undefined);
    return response.result;
  }

  send({
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "nerve-smoke-test", version: "1" },
    },
  });
  assert.deepEqual((await receive(1)).serverInfo, { name: "utsei-nerve", version: packageInfo.version });
  send({ method: "notifications/initialized" });
  send({ id: 2, method: "tools/list", params: {} });
  const { tools } = await receive(2);
  assert.ok(tools.find((tool) => tool.name === "lift_leg")?.inputSchema.properties.high);
  for (const name of ["perform", "play_animation"]) {
    const tool = tools.find((tool) => tool.name === name);
    assert.ok(tool?.inputSchema.properties.keyframes, `${name} must accept keyframes`);
  }

  assert.equal(tools.find((tool) => tool.name === "memory_search")?.annotations.readOnlyHint, true);
  assert.ok(tools.find((tool) => tool.name === "memory_remember")?.inputSchema.properties.value);
  assert.equal(tools.find((tool) => tool.name === "memory_forget")?.annotations.destructiveHint, true);

  child.stdin.end();
  const [code, signal] = await exited;
  assert.equal(signal, null);
  assert.equal(code, 0);
  assert.deepEqual(await responses.next(), { value: undefined, done: true });
});
