# utsei/link

TypeScript **MCP (Model Context Protocol)** server for **Utsei**. Connects AI clients (Claude, GPT, Gemini, and other MCP-compatible hosts) to your 3D companion via [`utsei/relay`](https://github.com/utsei/relay).

## Architecture

```
Claude / GPT / Gemini
        │  MCP (stdio)
        ▼
   utsei/link  (TypeScript)
        │  REST Control API
        ▼
   utsei/relay (Go Gateway)
        │  WebSocket Realtime API
        ▼
   utsei/stage (Godot 4 / GDScript)
```

## Available MCP Tools

| Tool | Description |
| --- | --- |
| `set_expression` | Change the character's facial expression (`name`, `intensity`) |
| `play_motion` | Trigger an animation or gesture (`name`, optional `duration`) |
| `look_at` | Point the character's gaze toward 3D coordinates (`x`, `y`, `z`) |
| `speak` | Send dialogue text with an optional emotion tag |
| `get_stage_status` | Query connected 3D stages and last event from `utsei/relay` |

## Quickstart

```bash
cp .env.example .env
npm install
npm run build
npm start
```

## MCP Client Configuration Example

```json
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
```

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `RELAY_URL` | `http://localhost:8080` | Base URL for `utsei/relay` REST Control API |

## License

MIT
