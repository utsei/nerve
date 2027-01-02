utsei/nerve is the TypeScript MCP (Model Context Protocol) server for Utsei.
It connects AI clients such as Claude, GPT, and Gemini to a 3D companion
through utsei/core.

Structure:
```text
src/
  index.ts
  shared/
    api/relay-client.ts
    config/env.ts
  module/core/features/
    companion/companion.tools.ts
    stage/stage.tools.ts
```

Tools:
```text
set_expression    Set the character's facial expression (name, intensity)
play_motion       Trigger a motion or gesture animation (name, duration)
set_pose          Hold numeric bone angles and hand poses
play_animation    Play a numeric sequence with optional looping
perform           Combine keyframes or a named motion with speech, gaze and expression
look_at           Point the character's gaze to coordinates (x, y, z)
speak             Send dialogue text with an optional emotion tag
get_stage_status  Query connected clients and last event from utsei/core
```

For chat reactions, the AI client can compose its own movement and send
[these example arguments](examples/salto.json) to perform. The motion name
is only a label when keyframes are present. Times are seconds, positions
are offsets in meters, and angles are XYZ degrees. Omitted joint, hand and
root channels retain their previous values. Use explicit zeros to reset
them. Expressions are triggered once per keyframe. Send play_motion with
name idle to stop a loop.

Quickstart:
```bash
cp .env.example .env
make install
make build
make start
```

Environment:
```text
RELAY_URL         Base URL for utsei/core (default: http://localhost:8080)
```

MCP Client Config:
```json
{
  "mcpServers": {
    "utsei-nerve": {
      "command": "node",
      "args": ["/absolute/path/to/nerve/dist/index.js"],
      "env": {
        "RELAY_URL": "http://localhost:8080"
      }
    }
  }
}
```

License: MIT

## CI and releases

[Nerve checks](.github/workflows/checks.yml) build TypeScript and test the MCP
stdio handshake on pull requests to `main`.
[Nerve release](.github/workflows/release.yml) reruns those checks on a push to
`main` and publishes standalone binaries for Linux x86-64, Windows x86-64,
macOS Apple Silicon, and macOS Intel. Each binary is tested as an MCP server
before release.

Download the executable for your platform from
[GitHub Releases](https://github.com/utsei/nerve/releases). Point your MCP
client at the downloaded file. On Linux and macOS, mark it executable with
`chmod +x <downloaded-filename>` first.
The binary uses stdin/stdout for MCP JSON-RPC and stderr for diagnostics.

```json
{
  "mcpServers": {
    "utsei-nerve": {
      "command": "/absolute/path/to/utsei-nerve-linux-x86_64",
      "env": {
        "RELAY_URL": "http://localhost:8080"
      }
    }
  }
}
```

Releases use semantic version tags such as `v1.0.0`. Before merging to
`main`, bump the version in `package.json` for a new release. Use the patch
number for fixes, the minor number for compatible features, and the major
number for breaking changes. The release workflow skips versions that are
already tagged.

### Personal memory tools

Enable `MEMORY_ENABLED=true` on your private Core instance. Nerve exposes
`memory_search` for relevant facts, `memory_remember` for stable preferences
and facts, and `memory_forget` to delete one by key. The MCP agent decides
whether memory will help with the current request. Core stores the facts
across app restarts and can also recall them during voice chat.
