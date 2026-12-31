utsei/link is the TypeScript MCP (Model Context Protocol) server for Utsei.
It connects AI clients such as Claude, GPT, and Gemini to a 3D companion
through utsei/relay.

Structure:
  src/index.ts
  src/shared/api/relay-client.ts
  src/shared/config/env.ts
  src/module/core/features/companion/companion.tools.ts
  src/module/core/features/stage/stage.tools.ts

Tools:
  set_expression    Set the character's facial expression (name, intensity)
  play_motion       Trigger a motion or gesture animation (name, duration)
  look_at           Point the character's gaze to coordinates (x, y, z)
  speak             Send dialogue text with an optional emotion tag
  get_stage_status  Query connected stages and last event from utsei/relay

Quickstart:
  cp .env.example .env
  make install
  make build
  make start

Environment:
  RELAY_URL         Base URL for utsei/relay (default: http://localhost:8080)

MCP Client Config:
  {
    "mcpServers": {
      "utsei-link": {
        "command": "node",
        "args": ["/absolute/path/to/link/dist/index.js"],
        "env": {
          "RELAY_URL": "http://localhost:8080"
        }
      }
    }
  }

License: MIT
