# WorldForge community world content format (v1)

Community world records are stored in `public.worldforge_worlds.content` as JSON. The first online player client supports a deliberately small, bounded subset:

```json
{
  "version": 1,
  "groundColor": "#1d5260",
  "objects": [
    { "type": "spawn", "x": 0, "y": 0, "z": 5 },
    { "type": "box", "x": 0, "y": 0.5, "z": 0,
      "width": 8, "height": 1, "depth": 8, "color": "#536eaa", "solid": true }
  ]
}
```

Limits enforced by the client: at most 500 objects, dimensions clamped to 0.2–40 units, and content payloads are limited to 1 MiB by the database check. Unknown object types are ignored. `spawn` defines the initial player position; `box` creates a basic block. This is not yet the full Studio serialization format and does not execute scripts from community content.

To publish a world, an authenticated owner inserts/updates their own row in `worldforge_worlds` and sets `status='published'`. The current browser client can read published worlds and save them to a cloud library. A Studio publishing workflow and moderation/reporting tools are still needed before public launch.
