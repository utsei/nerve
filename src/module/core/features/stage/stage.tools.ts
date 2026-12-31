import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { RelayClient } from "../../../../shared/api/relay-client.js";

export function registerStageTools(server: McpServer, relay: RelayClient) {
  server.tool(
    "get_stage_status",
    "Check connected 3D stages and last event from utsei/relay.",
    {},
    async () => {
      const status = await relay.getStatus();
      return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
    }
  );
}
