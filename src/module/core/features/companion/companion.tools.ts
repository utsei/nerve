import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v3";
import type { RelayClient } from "../../../../shared/api/relay-client.js";

function registerTypedTool<T>(
  server: McpServer,
  name: string,
  description: string,
  inputSchema: Record<string, z.ZodTypeAny>,
  handler: (args: T) => Promise<{ content: Array<{ type: "text"; text: string }> }>
) {
  (server as unknown as {
    registerTool: (
      n: string,
      cfg: { description: string; inputSchema: Record<string, z.ZodTypeAny> },
      cb: (args: T) => Promise<{ content: Array<{ type: "text"; text: string }> }>
    ) => unknown;
  }).registerTool(name, { description, inputSchema }, handler);
}

const EXPRESSION_DESC =
  "Facial expression name. Supported: neutral, happy, angry, sad, relaxed, surprised, blink, blinkLeft, blinkRight.";
const MOTION_DESC =
  "Body/head gesture name. Supported procedural gestures: idle, nod, shake, wave, bow, tilt (or any animation clip on the model).";

const expressionSchema = {
  name: z.string().min(1).describe(EXPRESSION_DESC),
  intensity: z
    .number()
    .min(0)
    .max(1)
    .default(1)
    .describe("Expression weight from 0 to 1"),
};

const motionSchema = {
  name: z.string().min(1).describe(MOTION_DESC),
  duration: z
    .number()
    .positive()
    .optional()
    .describe("Optional duration in seconds before returning to idle"),
};

const lookAtSchema = {
  x: z.number(),
  y: z.number(),
  z: z.number(),
};

const speakSchema = {
  text: z.string().min(1).describe("Dialogue text to animate mouth movement for"),
  emotion: z.string().optional().describe(EXPRESSION_DESC),
  intensity: z
    .number()
    .min(0)
    .max(1)
    .default(1)
    .describe("Emotion weight when emotion is provided"),
};

const performSchema = {
  text: z.string().min(1).optional().describe("Spoken reply text for mouth lip-sync"),
  expression: z.string().optional().describe(EXPRESSION_DESC),
  intensity: z
    .number()
    .min(0)
    .max(1)
    .default(1)
    .describe("Expression weight from 0 to 1"),
  motion: z.string().optional().describe(MOTION_DESC),
  duration: z
    .number()
    .positive()
    .optional()
    .describe("Optional gesture duration in seconds"),
  look_x: z
    .number()
    .optional()
    .describe("Optional head gaze target X; camera/user default is 0"),
  look_y: z
    .number()
    .optional()
    .describe("Optional head gaze target Y; camera/user default is 1.45"),
  look_z: z
    .number()
    .optional()
    .describe("Optional head gaze target Z; camera/user default is 1.5"),
};

export function registerCompanionTools(server: McpServer, relay: RelayClient) {
  registerTypedTool<{ name: string; intensity: number }>(
    server,
    "set_expression",
    "Set the 3D companion's facial expression.",
    expressionSchema,
    async ({ name, intensity }) => {
      const result = await relay.sendCommand({
        type: "expression",
        payload: { name, intensity },
      });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  registerTypedTool<{ name: string; duration?: number }>(
    server,
    "play_motion",
    "Play a body motion or head gesture on the 3D companion.",
    motionSchema,
    async ({ name, duration }) => {
      const result = await relay.sendCommand({
        type: "motion",
        payload: duration !== undefined ? { name, duration } : { name },
      });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  registerTypedTool<{ x: number; y: number; z: number }>(
    server,
    "look_at",
    "Point the 3D companion's head gaze toward a world target position. Camera/user default is around (0, 1.45, 1.5).",
    lookAtSchema,
    async ({ x, y, z: targetZ }) => {
      const result = await relay.sendCommand({
        type: "look_at",
        payload: { x, y, z: targetZ },
      });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  registerTypedTool<{ text: string; emotion?: string; intensity: number }>(
    server,
    "speak",
    "Animate the companion's mouth lip-sync while speaking dialogue text with an optional emotion.",
    speakSchema,
    async ({ text, emotion, intensity }) => {
      const payload: Record<string, unknown> = { text, intensity };
      if (emotion) payload.emotion = emotion;
      const result = await relay.sendCommand({
        type: "speak",
        payload,
      });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  registerTypedTool<{
    text?: string;
    expression?: string;
    intensity: number;
    motion?: string;
    duration?: number;
    look_x?: number;
    look_y?: number;
    look_z?: number;
  }>(
    server,
    "perform",
    "Animate the 3D companion in one call when replying in chat: combines expression, body gesture, head look-at, and mouth lip-sync.",
    performSchema,
    async ({ text, expression, intensity, motion, duration, look_x, look_y, look_z }) => {
      const results: Record<string, unknown> = {};

      if (look_x !== undefined && look_y !== undefined && look_z !== undefined) {
        results.look_at = await relay.sendCommand({
          type: "look_at",
          payload: { x: look_x, y: look_y, z: look_z },
        });
      }
      if (expression) {
        results.expression = await relay.sendCommand({
          type: "expression",
          payload: { name: expression, intensity },
        });
      }
      if (motion) {
        results.motion = await relay.sendCommand({
          type: "motion",
          payload: duration !== undefined ? { name: motion, duration } : { name: motion },
        });
      }
      if (text) {
        const speakPayload: Record<string, unknown> = { text, intensity };
        if (expression) speakPayload.emotion = expression;
        results.speak = await relay.sendCommand({
          type: "speak",
          payload: speakPayload,
        });
      }

      return { content: [{ type: "text", text: JSON.stringify(results, null, 2) }] };
    }
  );
}
