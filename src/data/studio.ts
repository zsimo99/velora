export interface StudioStat {
  value: string;
  numericValue: number;
  suffix: string;
  label: string;
}

export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  emphasis: string;
  tagline: string;
  description: string;
  deliverables: string[];
  metric: string;
  image: string;
  imageAlt: string;
  icon: "compass" | "layers" | "sparkles";
}

export interface MaterialSwatch {
  name: string;
  tone: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  titlePrefix: string;
  titleEmphasis: string;
  location: string;
  coordinates: string;
  category: string;
  year: string;
  area: string;
  materials: string[];
  swatches: MaterialSwatch[];
  summary: string;
  architectNote: string;
  image: string;
  imageAlt: string;
}

export interface ProcessPhase {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  duration: string;
  weekRange: string;
  tone: string;
  image: string;
  imageAlt: string;
}

export const NAV_SECTIONS = [
  { id: "hero", label: "Sanctuary", index: "01" },
  { id: "about", label: "Philosophy", index: "02" },
  { id: "services", label: "Atelier", index: "03" },
  { id: "projects", label: "Works", index: "04" },
  { id: "process", label: "Process", index: "05" },
  { id: "contact", label: "Inquire", index: "06" },
] as const;

export const HERO_STATS: StudioStat[] = [
  { value: "108", numericValue: 108, suffix: "", label: "Private Sanctuaries" },
  { value: "03", numericValue: 3, suffix: "", label: "Global Ateliers" },
  { value: "14", numericValue: 14, suffix: "", label: "Design Distinctions" },
];

export const SERVICES: ServiceItem[] = [
  {
    id: "interior-design",
    index: "01",
    title: "Architectural Interiors",
    emphasis: "Turnkey Atmosphere",
    tagline:
      "Complete residential direction uniting raw natural stone, smoked walnut, sculptural furniture, and calibrated dusk light.",
    description:
      "Holistic architectural interiors composed around tactile stone, fluted timber, bespoke furnishings, and indirect light choreography that transforms how every room breathes from dawn to twilight.",
    deliverables: [
      "Tactile Material Curation",
      "2700K Lighting Choreography",
      "Bespoke Art & Object Direction",
    ],
    metric: "Full Turnkey Atelier",
    image: "/images/service-interior.jpg",
    imageAlt:
      "Moody luxury living suite with fluted dark walnut paneling, warm concealed ceiling light, and sculptural cream bouclé armchair",
    icon: "compass",
  },
  {
    id: "space-planning",
    index: "02",
    title: "Spatial Choreography",
    emphasis: "Volume & Sightlines",
    tagline:
      "Precision architectural geometry engineered to unlock axial sightlines, acoustic stillness, and effortless flow.",
    description:
      "We carve structural volumes before selecting finishes — calibrating ceiling sweeps, doorway thresholds, acoustic absorption, and solar grazing across the seasons.",
    deliverables: [
      "Axial Sightline Architecture",
      "Acoustic & Volume Proportion",
      "Seasonal Daylight Studies",
    ],
    metric: "Precision Geometry",
    image: "/images/service-planning.jpg",
    imageAlt:
      "Double-height minimalist gallery with curved charcoal plaster wall and cantilevered limestone staircase with recessed step lighting",
    icon: "layers",
  },
  {
    id: "custom-solutions",
    index: "03",
    title: "Monolithic Joinery",
    emphasis: "Stone, Bronze & Millwork",
    tagline:
      "One-of-a-kind cantilevered stone kitchens, shadow-gap walnut walls, and patinated bronze crafted with European artisans.",
    description:
      "Every monolith island, fluted wall panel, concealed smart-living system, and hand-patinated bronze reveal is detailed to millimeter tolerance with master workshops in Switzerland and Italy.",
    deliverables: [
      "Cantilevered Stone Kitchens",
      "Shadow-Gap Timber Millwork",
      "Concealed Smart Architecture",
    ],
    metric: "European Master Craft",
    image: "/images/service-custom.jpg",
    imageAlt:
      "Cantilevered kitchen island carved from dark honed emperador marble and brushed antique bronze beside illuminated walnut millwork",
    icon: "sparkles",
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: "the-obsidian-residence",
    index: "01",
    title: "The Obsidian Residence",
    titlePrefix: "The Obsidian",
    titleEmphasis: "Residence",
    location: "Zurich, Switzerland",
    coordinates: "47°22'N · 8°32'E",
    category: "Residential Architecture",
    year: "2025",
    area: "680 m²",
    materials: [
      "Honed Basalt",
      "Blackened Steel",
      "Smoked Alpine Oak",
      "Brushed Bronze",
    ],
    swatches: [
      { name: "Honed Basalt", tone: "#2B2927" },
      { name: "Blackened Steel", tone: "#181716" },
      { name: "Alpine Oak", tone: "#5C4738" },
      { name: "Brushed Bronze", tone: "#9E7B56" },
    ],
    summary:
      "Carved into a quiet hillside overlooking Lake Zurich, balancing monolithic permanence with intimate twilight warmth through recessed bronze light slits and raw alpine stone.",
    architectNote:
      "We stripped away ornamental boundaries so the evening alpine horizon becomes the living room's primary luminous surface.",
    image: "/images/project-obsidian.jpg",
    imageAlt:
      "The Obsidian Residence living room in Zurich with dark honed basalt walls, recessed bronze light line, floating hearth, and alpine twilight view",
  },
  {
    id: "mediterranean-retreat",
    index: "02",
    title: "Mediterranean Retreat",
    titlePrefix: "Mediterranean",
    titleEmphasis: "Retreat",
    location: "Mallorca, Spain",
    coordinates: "39°41'N · 2°39'E",
    category: "Coastal Villa",
    year: "2025",
    area: "540 m²",
    materials: [
      "Marés Limestone",
      "Pale Smoked Oak",
      "Raw Belgian Linen",
      "Roman Travertine",
    ],
    swatches: [
      { name: "Marés Limestone", tone: "#C8B8A2" },
      { name: "Pale Oak", tone: "#9D856B" },
      { name: "Belgian Linen", tone: "#DFD6C8" },
      { name: "Travertine", tone: "#B7A690" },
    ],
    summary:
      "Sculptural monolithic limestone arches frame an uninterrupted horizon of sea and dusk sky, softening Mediterranean glare into serene, shadowed architectural geometry.",
    architectNote:
      "Every threshold curves gently to guide coastal air and warm twilight reflections deep into the stone pavilion.",
    image: "/images/project-mediterranean.jpg",
    imageAlt:
      "Mediterranean Retreat cliffside villa in Mallorca with monolithic warm limestone arches opening onto twilight sea horizon",
  },
  {
    id: "the-minimalist-villa",
    index: "03",
    title: "The Minimalist Villa",
    titlePrefix: "The Minimalist",
    titleEmphasis: "Villa",
    location: "Kyoto, Japan",
    coordinates: "35°00'N · 135°46'E",
    category: "Contemporary Sanctuary",
    year: "2024",
    area: "410 m²",
    materials: [
      "Charred Cedar",
      "Warm Microcement",
      "Honed Travertine",
      "Slender Black Steel",
    ],
    swatches: [
      { name: "Charred Cedar", tone: "#231E1B" },
      { name: "Microcement", tone: "#8D847B" },
      { name: "Travertine", tone: "#C9BDA9" },
      { name: "Black Steel", tone: "#1A1918" },
    ],
    summary:
      "A meditative architectural study in stillness, reflection, and shadow. Water courtyards dissolve interior boundaries while grazing cove light traces pure timber proportions.",
    architectNote:
      "Designed around silence and seasonal light — where negative space carries as much presence as carved stone.",
    image: "/images/project-minimalist.jpg",
    imageAlt:
      "The Minimalist Villa in Kyoto featuring charred cedar walls, stone dining table, and serene twilight courtyard",
  },
  {
    id: "urban-penthouse",
    index: "04",
    title: "Urban Penthouse",
    titlePrefix: "Urban",
    titleEmphasis: "Penthouse",
    location: "New York, USA",
    coordinates: "40°45'N · 73°58'W",
    category: "Sky Residence",
    year: "2026",
    area: "520 m²",
    materials: [
      "Curved Smoked Oak",
      "Emperador Marble",
      "Champagne Leather",
      "Architectural Bronze",
    ],
    swatches: [
      { name: "Smoked Oak", tone: "#4A3A2E" },
      { name: "Emperador", tone: "#382C25" },
      { name: "Champagne", tone: "#C9AD8C" },
      { name: "Bronze", tone: "#8C6A47" },
    ],
    summary:
      "Suspended sixty stories above Manhattan, pairing an acoustic smoked-oak canopy with panoramic bronze-framed glazing overlooking the glowing blue-hour skyline.",
    architectNote:
      "A quiet obsidian haven above the velocity of the city — calibrated with circadian cove light and monolithic marble craft.",
    image: "/images/project-penthouse.jpg",
    imageAlt:
      "Urban Penthouse in New York at dusk with soaring bronze-framed skyline windows and dark sculptural furniture",
  },
];

export const PROCESS_PHASES: ProcessPhase[] = [
  {
    id: "discover",
    index: "01",
    title: "Immersion",
    subtitle: "Reading light, landscape, and daily ritual",
    description:
      "Every commission begins with deep site immersion — charting solar arcs, structural bones, acoustic behavior, and the unhurried rituals of how you inhabit home.",
    deliverables: [
      "Site & Daylight Audit",
      "Ritual Choreography",
      "Sensory Material Brief",
    ],
    duration: "Weeks 01 — 03",
    weekRange: "WKS 01–03",
    tone: "#090807",
    image: "/images/process-discover.jpg",
    imageAlt:
      "Architectural atelier material study featuring travertine, brushed bronze, fluted walnut, linen fabric, and spatial line drawings under warm grazing light",
  },
  {
    id: "concept",
    index: "02",
    title: "Architecture",
    subtitle: "Sculpting volume, curve, and twilight mood",
    description:
      "We translate intuition into spatial geometry — defining arched thresholds, luminous ceiling sweeps, and stone-and-walnut dialogues that anchor emotional stillness.",
    deliverables: [
      "Spatial Narrative",
      "2700K Lighting Architecture",
      "Physical Stone & Timber Boards",
    ],
    duration: "Weeks 04 — 08",
    weekRange: "WKS 04–08",
    tone: "#0E0C0A",
    image: "/images/process-concept.jpg",
    imageAlt:
      "Minimalist concept gallery with monumental curved fluted walnut archway outlined by warm golden LED halo light and sculptural cream armchair",
  },
  {
    id: "design",
    index: "03",
    title: "Detailing",
    subtitle: "Millimeter precision in every shadow gap",
    description:
      "Every recessed bronze reveal, handleless walnut joint, acoustic baffle, and bookmatched stone vein is engineered to architectural tolerances alongside master craftspeople.",
    deliverables: [
      "Technical Joinery Drawings",
      "Bespoke Furniture Fabrication",
      "Circadian Control Specs",
    ],
    duration: "Weeks 09 — 16",
    weekRange: "WKS 09–16",
    tone: "#120F0C",
    image: "/images/process-design.jpg",
    imageAlt:
      "Close-up precision architectural detailing of curved microcement wall, brushed champagne-bronze shadow-gap trim, and fluted smoked walnut",
  },
  {
    id: "build",
    index: "04",
    title: "Realization",
    subtitle: "Shepherding raw craft into living permanence",
    description:
      "From structural realization to final evening dimming calibration and bespoke curation, our principals guide every day on site until the house breathes effortlessly.",
    deliverables: [
      "On-Site Art Direction",
      "Master Artisan Installation",
      "Twilight Light Calibration",
    ],
    duration: "Through Handover",
    weekRange: "HANDOVER",
    tone: "#0B0A09",
    image: "/images/process-build.jpg",
    imageAlt:
      "Completed luxury architectural atrium at dusk with soaring vaulted plaster ceiling, seamless perimeter lighting, and dark reflection courtyard",
  },
];

export const STUDIO_CONTACT = {
  email: "studio@velora-interiors.com",
  phone: "+41 44 580 24 90",
  studios: ["Zurich", "Milan", "New York"],
  coordinates: "47°22'N 8°32'E",
  commissionNote: "Six private commissions accepted annually.",
  socials: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "Behance", href: "https://behance.net" },
    { label: "Pinterest", href: "https://pinterest.com" },
    { label: "LinkedIn", href: "https://linkedin.com" },
  ],
} as const;
