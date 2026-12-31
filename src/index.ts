import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { RelayClient } from "./relay-client.js";

const relayUrl = process.env.RELAY_URL ?? "http://localhost:8080";
const relay = new RelayClient(relayUrl);

const server = new McpServer({
  name: "utsei-link",
  version: "0.1.0",
});

server.tool(
  "set_expression",
  "Set the 3D companion's facial expression.",
  {
    name: z.string().describe("Expression name (e.g. happy, sad, surprised, neutral)"),
    intensity: z.number().min(0).max(1).default(1).describe("Expression weight from 0 to 1"),
  },
  async ({ name, intensity }) => {
    const result = await relay.sendCommand({
      type: "expression",
      payload: { name, intensity },
    });
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

server.tool(
  "play_motion",
  "Play a body motion or gesture animation on the 3D companion.",
  {
    name: z.string().describe("Animation or gesture name (e.g. wave, nod, idle)"),
    duration: z.number().positive().optional().describe("Optional duration in seconds"),
  },
  async ({ name, duration }) => {
    const result = await relay.sendCommand({
      type: "motion",
      payload: duration !== undefined ? { name, duration } : { name },
    });
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

server.tool(
  "look_at",
  "Point the 3D companion's gaze toward a target position.",
  {
    x: z.number(),
    y: z.number(),
    z: z.number(),
  },
  async ({ x, y, z: targetZ }) => {
    const result = await relay.sendCommand({
      type: "look_at",
      payload: { x, y, z: targetZ },
    });
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

server.tool(
  "speak",
  "Send dialogue text for the companion to speak with an optional emotion.",
  {
    text: z.string().min(1),
    emotion: z.string().optional(),
  },
  async ({ text, emotion }) => {
    const result = await relay.sendCommand({
      type: "speak",
      payload: emotion ? { text, emotion } : { text },
    });
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

server.tool(
  "get_stage_status",
  "Check connected 3D stages and last event from utsei/relay.",
  {},
  async () => {
    const status = await relay.getStatus();
    return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Failed to start utsei/link:", err);
  process.exit(1);
});
