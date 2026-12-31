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
