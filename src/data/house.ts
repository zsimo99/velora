/** Architectural spec notes pinned to real objects in the 3D house. */
export const NOTES = [
  {
    code: "01 · SEATING",
    from: 0.27,
    to: 0.6,
    at: [-0.1, 1.05, -9.9],
    title: "Sculpted Bouclé Sofa",
    detail: "Five-module Belgian wool · bespoke curve",
  },
  {
    code: "02 · HEARTH",
    from: 0.3,
    to: 0.52,
    at: [3.5, 1.7, -6.0],
    title: "Suspended Steel Hearth",
    detail: "Hand-blackened steel · open live flame",
  },
  {
    code: "03 · MONOLITH",
    from: 0.3,
    to: 0.56,
    at: [0.55, 0.42, -6.75],
    title: "Travertine Drum Table",
    detail: "Honed Roman travertine · solid plinth",
  },
  {
    code: "04 · LUMINAIRE",
    from: 1.56,
    to: 1.7,
    at: [-12.9, 2.32, -7.8],
    title: "Halo Ring Pendant",
    detail: "2700K indirect dimmer · blackened brass",
  },
  {
    code: "05 · APERTURE",
    from: 1.6,
    to: 1.79,
    at: [-17.8, 1.5, -6.3],
    title: "West Corner Glazing",
    detail: "Low-iron glass framed for alpine twilight",
  },
  {
    code: "06 · CANTILEVER",
    from: 2.72,
    to: 2.86,
    at: [-14.4, 0.85, 2.5],
    title: "Emperador Stone Island",
    detail: "Dark marble suspended over lit bronze",
  },
  {
    code: "07 · MILLWORK",
    from: 2.71,
    to: 2.84,
    at: [-15.9, 1.9, 6.1],
    title: "Smoked Walnut Wall",
    detail: "Concealed shadow-gap joinery · zero pulls",
  },
  {
    code: "08 · THRESHOLD",
    from: 4.79,
    to: 4.88,
    at: [-47.6, 2.2, -1.7],
    title: "Stepped Travertine Portal",
    detail: "Triple-halo indirect cove · stone & walnut",
  },
] as const;

/** Architectural pillars revealed in the second beat of the Dining Pavilion. */
export const PRINCIPLES = [
  {
    numeral: "I",
    spec: "2700K COVE LIGHT",
    title: "Dusk First",
    text: "We design every room for the final hour of daylight, carving ceiling coves and shadow lines that deepen after sunset.",
  },
  {
    numeral: "II",
    spec: "STONE · TIMBER · BRONZE",
    title: "Living Patina",
    text: "Honed travertine, smoked walnut, raw wool, and unlacquered bronze — honest materials chosen to grow richer over decades.",
  },
  {
    numeral: "III",
    spec: "AXIAL GEOMETRY",
    title: "Silent Sightlines",
    text: "What unfolds through each doorway, and where your eye naturally settles next, is drawn before a single piece of furniture.",
  },
] as const;

/** Architectural telemetry for the floating FloorPlan HUD per chapter. */
export const ROOM_TELEMETRY = [
  {
    code: "01",
    name: "Hearth Salon",
    subtitle: "Living Sanctuary",
    elevation: "+4.10m",
    lightSpec: "2700K Cove",
  },
  {
    code: "02",
    name: "Dining Pavilion",
    subtitle: "Spatial Philosophy",
    elevation: "+3.40m",
    lightSpec: "2400K Halo",
  },
  {
    code: "03",
    name: "Monolith Kitchen",
    subtitle: "Atelier Disciplines",
    elevation: "+3.40m",
    lightSpec: "2700K Niche",
  },
  {
    code: "04",
    name: "Private Gallery",
    subtitle: "Selected Works",
    elevation: "+3.40m",
    lightSpec: "3000K Wash",
  },
  {
    code: "05",
    name: "Arch Atelier",
    subtitle: "Four Movements",
    elevation: "+4.50m",
    lightSpec: "2700K Portal",
  },
  {
    code: "06",
    name: "Twilight Terrace",
    subtitle: "Private Commissions",
    elevation: "Open Sky",
    lightSpec: "Hearth & Dusk",
  },
] as const;
