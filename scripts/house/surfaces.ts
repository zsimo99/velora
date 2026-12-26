/** Average colour (sRGB hex) of every surface: the ray tracer bounces light with it,
 *  and the texture generator paints around it. `null` marks parts that emit light. */
export const SURFACES = {
  plaster: 0x9a9187,
  ceiling: 0x8b8279,
  floor: 0x77706a,
  deck: 0x7d756c,
  walnut: 0x604a3b,
  travertine: 0xc2b39e,
  marble: 0x332a25,
  boucle: 0xd2c8ba,
  boucleDark: 0x8d7b6b,
  linen: 0xbfb4a4,
  rug: 0x84776a,
  black: 0x1b1815,
  bronze: 0x8f7d68,
  ceramic: 0x6f5543,
  ceramicPale: 0xccbfae,
  leaf: 0x5f6c4a,
  bark: 0x5b4736,
  water: 0x0c0f12,
  glow: null,
  glowSoft: null,
  lens: null,
  glass: null,
} as const;

export type SurfaceName = keyof typeof SURFACES;
