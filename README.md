This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## The 3D house

The page does not light the house live. It loads files made ahead of time into `public/house`, which is why it looks ray-traced and still runs smoothly.

| To change | Edit | Then run |
| --- | --- | --- |
| Furniture, walls, lamps | `scripts/house/rooms.ts` | `npm run bake` (about 20 minutes; `npm run bake -- draft` for a quick look) |
| Materials | `scripts/house/textures.mts` | `npm run textures` |
| Mountains and sky | `scripts/house/sky.mts` | `npm run sky` |
| Camera walk | `src/three/route.ts` | `npm test`, then `npm run bake` |
| Mood strength and colour | `MOODS` in `src/three/stage.ts` | nothing |
