# WorldForge Client — Visual & Catalog Update

## Included
- Roblox-inspired dark slate/blue interface styling and raised, tactile buttons.
- Animated falling-block background (automatically becomes still when reduced motion is enabled).
- World loading cover with the world's published thumbnail/icon, title, and loading indicator.
- A blocky, articulated 3D player avatar with head, face, torso, arms, legs, hair, hat, backpack, and wings.
- A free Catalog with starter hair, hats, shirts, pants, faces, and accessories.
- Roblox-inspired mobile thumbstick and blue circular jump button.

## Files changed
- `ios-client/index.html`
- `ios-client/client.js`
- `ios-client/sw.js` (cache version bumped so installed clients fetch the new interface)

## Catalog storage note
Catalog items are free and can be equipped in the current client. Equipped items are stored in this browser/device using local storage. They are not yet stored in a Supabase avatar inventory, so they do not sync between devices yet. The current game icon loader uses the community world's `thumbnail_url` when available and falls back to its icon/initial.

## Updating GitHub
Upload the three changed files to the same `ios-client/` folder in the existing WorldForge repository, replacing the old versions. Keep the existing root `config.js`, Supabase settings, migration, and other project files unchanged. After deployment, close and reopen the installed PWA; the service worker cache version has been updated to refresh the client assets.
