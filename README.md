# utsei/link

TypeScript **MCP (Model Context Protocol)** server for **Utsei** following a modular structure (`src/shared`, `src/module/core/features`). Connects AI clients (Claude, GPT, Gemini, and other MCP-compatible hosts) to your 3D companion via [`utsei/relay`](https://github.com/utsei/relay).

## Project Structure

```
.
├── Makefile
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── shared/
    │   ├── api/
    │   │   └── relay-client.ts
    │   └── config/
    │       └── env.ts
    └── module/
        └── core/
            └── features/
                ├── companion/
                │   └── companion.tools.ts
                └── stage/
                    └── stage.tools.ts
```

## Available MCP Tools

- `companion`: `set_expression`, `play_motion`, `look_at`, `speak`
- `stage`: `get_stage_status`

## Quickstart

```bash
cp .env.example .env
make install
make build
make start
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

## License

MIT
