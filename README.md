# Velora

A 3D website for a fictional interior design studio. Scrolling walks you through a house, room by room, and each room is a section of the site.

**[Live site](https://velora-orcin-zeta.vercel.app/)** · Built with AI assistance (Claude Code)

![Living room at dusk](docs/screenshots/01-living-room.jpg)

| | |
| --- | --- |
| ![Dining room](docs/screenshots/02-dining-room.jpg) | ![Kitchen](docs/screenshots/03-kitchen.jpg) |
| ![Gallery](docs/screenshots/04-gallery.jpg) | ![Studio](docs/screenshots/05-studio.jpg) |
| ![Terrace](docs/screenshots/06-terrace.jpg) | ![View without the interface](docs/screenshots/09-cinema-view.jpg) |

The light can be switched between dusk, dawn and nocturne:

| Dawn | Nocturne |
| --- | --- |
| ![Living room at dawn](docs/screenshots/07-dawn.jpg) | ![Living room at night](docs/screenshots/08-nocturne.jpg) |

On a phone:

<p>
  <img src="docs/screenshots/mobile-living-room.jpg" alt="Living room on a phone" width="32%">
  <img src="docs/screenshots/mobile-gallery.jpg" alt="Gallery on a phone" width="32%">
  <img src="docs/screenshots/mobile-terrace.jpg" alt="Terrace on a phone" width="32%">
</p>

## Run it

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

Made with Next.js, React, Three.js, Framer Motion and Tailwind CSS.

## The 3D house

The page does not light the house live. It loads files made ahead of time into `public/house`, which is why it looks ray-traced and still runs smoothly.

| To change | Edit | Then run |
| --- | --- | --- |
| Furniture, walls, lamps | `scripts/house/rooms.ts` | `npm run bake` (about 20 minutes; `npm run bake -- draft` for a quick look) |
| Materials | `scripts/house/textures.mts` | `npm run textures` |
| Mountains and sky | `scripts/house/sky.mts` | `npm run sky` |
| Camera walk | `src/three/route.ts` | `npm test`, then `npm run bake` |
| Mood strength and colour | `MOODS` in `src/three/stage.ts` | nothing |
