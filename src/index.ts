import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerCompanionTools } from "./module/core/features/companion/companion.tools.js";
import { registerStageTools } from "./module/core/features/stage/stage.tools.js";
import { RelayClient } from "./shared/api/relay-client.js";
import { env } from "./shared/config/env.js";

const relay = new RelayClient(env.relayUrl);

const server = new McpServer({
  name: "utsei-nerve",
  version: "0.1.0",
});

registerCompanionTools(server, relay);
registerStageTools(server, relay);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Failed to start utsei/nerve:", err);
  process.exit(1);
});
