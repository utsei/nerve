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
  "Simple built-in gesture name. Supported: idle, nod, shake, wave (hi/hello), bow, tilt, thumbs_up, peace, clap, raise_hand, shrug, cheer, think, point, hips, cross_arms, hug, salto (backflip), frontflip, jump, spin (or any animation clip). Use these for simple gestures or omit motion/keyframes on normal chat for the natural speaking gesture. For creative routines like dances, walks, or custom choreography, compose keyframes with play_animation (or perform with keyframes) and plant_feet=true.";
const HAND_DESC =
  "Optional hand preset: relaxed, open, clap, fist, thumbs_up, peace, point.";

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

const BONE_AXES_DESC =
  "Euler degrees [x, y, z] in character space (+X left, +Y up, +Z forward). Arms (from T-pose): LeftUpperArm down=[0,0,-73], out=+Z, forward=-X or -Y (+X/+Y swings BACK); RightUpperArm down=[0,0,73], out=-Z, forward=-X or +Y (+X/-Y swings BACK). Legs (standing): Left/RightUpperLeg forward/raise knee=-X, back=+X, step out Left=+Z / Right=-Z; Left/RightLowerLeg bend knee back=+X ONLY; Left/RightFoot point down/tiptoe=+X, lift toes=-X, roll=+/-Z, yaw=+/-Y; Left/RightToes curl down=+X, flex up=-X. Torso/head: Hips/Spine/Chest/UpperChest/Neck/Head lean forward=+X, twist left=+Y, tilt right=+Z.";

const BONE_LIST_DESC =
  "Hips, Spine, Chest, UpperChest, Neck, Head, Left/RightShoulder, Left/RightUpperArm, Left/RightLowerArm, Left/RightHand, Left/RightUpperLeg, Left/RightLowerLeg, Left/RightFoot, Left/RightToes, plus finger bones (e.g. RightIndexProximal, RightIndexIntermediate, RightIndexDistal, LeftThumbMetacarpal).";

const poseSchema = {
  bones: z
    .record(z.string(), z.array(z.number()).length(3))
    .optional()
    .describe(
      `Map of humanoid bone name to [x, y, z] ${BONE_AXES_DESC} Bones: ${BONE_LIST_DESC}`
    ),
  position: z
    .array(z.number())
    .length(3)
    .optional()
    .describe("Optional root offset [x, y, z] in meters"),
  rotation: z
    .array(z.number())
    .length(3)
    .optional()
    .describe("Optional root rotation [x, y, z] in degrees around center of mass"),
  plant_feet: z
    .boolean()
    .default(false)
    .describe("Automatically keep the lowest foot or toe grounded on the floor for standing/bent-knee poses"),
  left_hand: z.string().optional().describe(HAND_DESC),
  right_hand: z.string().optional().describe(HAND_DESC),
  duration: z
    .number()
    .positive()
    .default(3)
    .describe("Duration in seconds before smoothly returning to idle"),
};

const keyframeSchema = z.object({
  time: z.number().min(0).describe("Timestamp in seconds from animation start"),
  bones: z
    .record(z.string(), z.array(z.number()).length(3))
    .optional()
    .describe(
      `Local Euler offsets [x,y,z] in degrees. ${BONE_AXES_DESC} Bones: ${BONE_LIST_DESC} Omit spaces in bone names.`
    ),
  position: z
    .array(z.number())
    .length(3)
    .optional()
    .describe("Optional root offset [x, y, z] in meters (e.g. [0, 0.8, 0] to jump)"),
  rotation: z
    .array(z.number())
    .length(3)
    .optional()
    .describe("Optional root rotation [x, y, z] degrees around center of mass (e.g. [-360, 0, 0] for backflip, [0, 360, 0] for spin)"),
  left_hand: z.string().optional().describe(HAND_DESC),
  right_hand: z.string().optional().describe(HAND_DESC),
  expression: z.string().optional().describe(EXPRESSION_DESC),
});

const animationSchema = {
  name: z.string().default("custom").describe("Descriptive name for the custom animation"),
  keyframes: z
    .array(keyframeSchema)
    .min(2)
    .describe("Start at time 0, increase time in seconds. Omitted channels hold their previous values. Include a recovery pose. For dances/walks, animate Hips, UpperLeg, LowerLeg, Foot, and Toes alternately with plant_feet=true (e.g. lift left knee: LeftUpperLeg [-30,0,10], LeftLowerLeg [55,0,0], LeftFoot [20,0,0], LeftToes [12,0,0])."),
  loop: z.boolean().default(false).describe("Whether to loop the animation continuously"),
  plant_feet: z
    .boolean()
    .default(false)
    .describe("Keep the supporting (lowest) foot or toe grounded on the floor automatically. Recommended true for dances, walks, squats, and kicks; false for jumps/flips."),
};

type Keyframe = z.infer<typeof keyframeSchema>;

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
  keyframes: animationSchema.keyframes.optional(),
  loop: animationSchema.loop,
  plant_feet: animationSchema.plant_feet,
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
    "Play a simple built-in gesture (wave/hi, thumbs_up, peace, clap, shrug, cheer, think, point, hips, cross_arms, hug, salto/backflip, frontflip, jump, spin, bow, nod, shake, tilt). For dances, walks, or creative full-body routines, choreograph with play_animation.",
    motionSchema,
    async ({ name, duration }) => {
      const result = await relay.sendCommand({
        type: "motion",
        payload: duration !== undefined ? { name, duration } : { name },
      });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  registerTypedTool<{
    bones?: Record<string, number[]>;
    position?: number[];
    rotation?: number[];
    plant_feet: boolean;
    left_hand?: string;
    right_hand?: string;
    duration: number;
  }>(
    server,
    "set_pose",
    "Directly pose any humanoid bones (hips, torso, neck, head, arms, legs, knees, feet, toes, fingers), optional root position/rotation, foot grounding, and hand presets on the 3D companion for custom full-body poses.",
    poseSchema,
    async ({ bones, position, rotation, plant_feet, left_hand, right_hand, duration }) => {
      const payload: Record<string, unknown> = { duration, plant_feet };
      if (bones) payload.bones = bones;
      if (position) payload.position = position;
      if (rotation) payload.rotation = rotation;
      if (left_hand) payload.left_hand = left_hand;
      if (right_hand) payload.right_hand = right_hand;
      const result = await relay.sendCommand({
        type: "pose",
        payload,
      });
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  registerTypedTool<{
    name: string;
    keyframes: Keyframe[];
    loop: boolean;
    plant_feet: boolean;
  }>(
    server,
    "play_animation",
    "Invent and play any custom multi-keyframe full-body animation (flips, dances, walks, hugs, martial arts, custom gestures) using numeric joint angles (including hips, torso, legs, knees, feet, toes, head, arms, fingers), root position/rotation, plant_feet grounding, hand presets, and expressions.",
    animationSchema,
    async ({ name, keyframes, loop, plant_feet }) => {
      const result = await relay.sendCommand({
        type: "animation",
        payload: { name, keyframes, loop, plant_feet },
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
    keyframes?: Keyframe[];
    loop: boolean;
    plant_feet: boolean;
    duration?: number;
    look_x?: number;
    look_y?: number;
    look_z?: number;
  }>(
    server,
    "perform",
    "Combine speech, expression, gaze, and optional motion/keyframes. When text is provided, gaze/motion/keyframes are bundled into speak so everything starts together with the audio. Use built-in motion presets for simple gestures (or omit motion/keyframes for normal chat so the natural speaking gesture plays); compose custom keyframes for creative full-body routines such as dances, walks, or custom choreography. Keyframes override motion and duration.",
    performSchema,
    async ({ text, expression, intensity, motion, keyframes, loop, plant_feet, duration, look_x, look_y, look_z }) => {
      const results: Record<string, unknown> = {};

      if (text) {
        const speakPayload: Record<string, unknown> = { text, intensity };
        if (expression) speakPayload.emotion = expression;
        if (look_x !== undefined && look_y !== undefined && look_z !== undefined) {
          speakPayload.look_at = { x: look_x, y: look_y, z: look_z };
        }
        if (keyframes) {
          speakPayload.motion = motion ?? "custom";
          speakPayload.keyframes = keyframes;
          speakPayload.loop = loop;
          speakPayload.plant_feet = plant_feet;
        } else if (motion) {
          speakPayload.motion = motion;
          if (duration !== undefined) speakPayload.duration = duration;
        }
        results.speak = await relay.sendCommand({
          type: "speak",
          payload: speakPayload,
        });
        return { content: [{ type: "text", text: JSON.stringify(results, null, 2) }] };
      }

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
      if (keyframes) {
        results.animation = await relay.sendCommand({
          type: "animation",
          payload: { name: motion ?? "custom", keyframes, loop, plant_feet },
        });
      } else if (motion) {
        results.motion = await relay.sendCommand({
          type: "motion",
          payload: duration !== undefined ? { name: motion, duration } : { name: motion },
        });
      }

      return { content: [{ type: "text", text: JSON.stringify(results, null, 2) }] };
    }
  );
}
