import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { RelayClient } from "../../../../shared/api/relay-client.js";

export function registerCompanionTools(server: McpServer, relay: RelayClient) {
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
}
