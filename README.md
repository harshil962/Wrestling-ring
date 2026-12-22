# Wrestling Arena

An original browser-based 3D arcade wrestling game built with **JavaScript, Three.js, and Vite**.

## Current milestone

- Three.js renderer and responsive canvas
- Low-poly wrestling ring, ropes, posts, turnbuckles, and arena lighting
- Procedural stadium crowd
- Temporary original wrestler silhouettes: Thunder (blue) and Titan (red)
- Responsive title overlay and slow cinematic camera movement

The wrestlers are temporary geometry placeholders. Rigged GLB characters, animation, player controls, combat, AI, sound, and platform SDK adapters are planned milestones.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

The Vite build is configured with relative asset paths for static HTML5 hosting. The production archive must place the generated `dist/` contents at the ZIP root so `index.html` is at the root.

## Platform targets

This project is intended for **Playgama** and **CrazyGames**. Platform adapters are deliberately kept separate from the shared game engine. Before submission, integrate and test the currently required platform SDK/bridge lifecycle, audio mute/pause behavior, save support where applicable, device support, archive size, and each platform's QA process.

Do not add external advertising. Use only the platform-approved monetization integration if/when the game is eligible.

## Original content

All characters, names, visuals, sounds, and branding should remain original. Do not use third-party wrestling promotions, logos, likenesses, or unlicensed music.

## Development approach

Implement in small milestones. After each milestone:
1. Inspect the changed files.
2. Run the local preview.
3. Check browser console and responsive behavior.
4. Run `npm run build`.
5. Fix issues before moving on.