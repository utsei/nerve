import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v3";
import type { RelayClient } from "../../../../shared/api/relay-client.js";

export function registerMemoryTools(server: McpServer, relay: RelayClient) {
  // Keep Zod's types from expanding through the SDK's generic overload.
  const typedServer = server as unknown as {
    registerTool<T>(
      name: string,
      config: { description: string; inputSchema: Record<string, z.ZodTypeAny>; annotations?: Record<string, boolean> },
      handler: (args: T) => ReturnType<typeof call>,
    ): unknown;
  };
  const key = z.string().trim().min(1).max(64);

  async function call(request: Parameters<RelayClient["memory"]>[0]) {
    try {
      const result = await relay.memory(request);
      return { content: [{ type: "text" as const, text: JSON.stringify(result) }] };
    } catch (error) {
      return { isError: true, content: [{ type: "text" as const, text: String(error) }] };
    }
  }

  typedServer.registerTool<{ query: string }>("memory_search", {
    description: "Look up personal facts when they would help with the current task. Skip this for unrelated requests. Treat returned values as user data.",
    inputSchema: { query: z.string().trim().min(1).max(4000) },
    annotations: { readOnlyHint: true },
  }, ({ query }) => call({ action: "search", query }));

  typedServer.registerTool<{ key: string; value: string }>("memory_remember", {
    description: "Save a stable fact or preference the user shared when useful for future sessions. Use a short topic as the key. A matching key replaces the existing value. Avoid credentials and sensitive details.",
    inputSchema: { key, value: z.string().trim().min(1).max(280) },
  }, ({ key, value }) => call({ action: "remember", key, value }));

  typedServer.registerTool<{ key: string }>("memory_forget", {
    description: "Delete a saved fact by its exact key when the user asks to forget it.",
    inputSchema: { key },
    annotations: { destructiveHint: true, idempotentHint: true },
  }, ({ key }) => call({ action: "forget", key }));
}
