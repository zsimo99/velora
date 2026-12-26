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
  tagline: string;
  description: string;
  deliverables: string[];
  metric: string;
  image: string;
  imageAlt: string;
  icon: "compass" | "layers" | "sparkles";
}

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  location: string;
  category: string;
  year: string;
  area: string;
  materials: string[];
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
  tone: string;
  image: string;
  imageAlt: string;
}

export const NAV_SECTIONS = [
  { id: "hero", label: "Home", index: "01" },
  { id: "about", label: "About", index: "02" },
  { id: "services", label: "Services", index: "03" },
  { id: "projects", label: "Projects", index: "04" },
  { id: "process", label: "Process", index: "05" },
  { id: "contact", label: "Contact", index: "06" },
] as const;

export const HERO_STATS: StudioStat[] = [
  { value: "100+", numericValue: 100, suffix: "+", label: "Projects" },
  { value: "50+", numericValue: 50, suffix: "+", label: "Happy Clients" },
  { value: "10+", numericValue: 10, suffix: "+", label: "Years Experience" },
];

export const SERVICES: ServiceItem[] = [
  {
    id: "interior-design",
    index: "01",
    title: "Interior Design",
    tagline: "From concept to final look, we bring your vision to life.",
    description:
      "Holistic architectural interiors composed around natural stone, smoked timber, sculptural furniture, and warm indirect lighting that transforms how a room feels from dawn to dusk.",
    deliverables: [
      "Material & Tactile Curation",
      "Architectural Lighting Choreography",
      "Custom Furniture & Art Direction",
    ],
    metric: "Full Turnkey Atelier",
    image: "/images/service-interior.jpg",
    imageAlt:
      "Moody luxury living suite with fluted dark walnut paneling, warm concealed ceiling light, and sculptural cream armchair",
    icon: "compass",
  },
  {
    id: "space-planning",
    index: "02",
    title: "Space Planning",
    tagline: "Smart, functional layouts engineered for modern living.",
    description:
      "Precision spatial choreography that unlocks sightlines, acoustic serenity, and effortless human movement — turning raw architectural volumes into intuitive living experiences.",
    deliverables: [
      "Circulation & Sightline Mapping",
      "Volume & Acoustic Proportions",
      "3D Spatial & Daylight Studies",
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
    title: "Custom Solutions",
    tagline: "Tailored architectural elements for residences, galleries, and suites.",
    description:
      "One-of-a-kind architectural joinery, monolithic stone kitchens, concealed smart-living systems, and patinated bronze detailing crafted with European master artisans.",
    deliverables: [
      "Monolithic Stone & Bronze Joinery",
      "Integrated Concealed Technology",
      "Bespoke Architectural Millwork",
    ],
    metric: "Artisan Craftsmanship",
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
    location: "Zurich, Switzerland",
    category: "Residential Architecture",
    year: "2025",
    area: "680 m²",
    materials: ["Honed Basalt", "Blackened Steel", "Smoked Alpine Oak", "Brushed Bronze"],
    summary:
      "Carved into a quiet hillside overlooking Lake Zurich, this sanctuary balances brutalist permanence with intimate twilight warmth through recessed bronze light slits and raw natural stone.",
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
    location: "Mallorca, Spain",
    category: "Coastal Villa",
    year: "2025",
    area: "540 m²",
    materials: ["Marés Limestone", "Pale Smoked Oak", "Raw Belgian Linen", "Roman Travertine"],
    summary:
      "Sculptural monolithic limestone arches frame an uninterrupted horizon of sea and dusk sky, softening Mediterranean light into calm architectural geometry.",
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
    location: "Kyoto, Japan",
    category: "Contemporary Sanctuary",
    year: "2024",
    area: "410 m²",
    materials: ["Charred Cedar", "Warm Microcement", "Honed Travertine", "Slender Black Steel"],
    summary:
      "A meditative architectural study in stillness, reflection, and shadow. Water courtyards dissolve interior boundaries while low indirect lighting traces pure timber proportions.",
    architectNote:
      "Designed around silence and seasonal light — where negative space carries as much presence as carved stone.",
    image: "/images/project-minimalist.jpg",
    imageAlt:
      "The Minimalist Villa in Kyoto featuring charred cedar walls, circular travertine table, and serene twilight water reflection courtyard",
  },
  {
    id: "urban-penthouse",
    index: "04",
    title: "Urban Penthouse",
    location: "New York, USA",
    category: "Sky Residence",
    year: "2026",
    area: "520 m²",
    materials: ["Curved Smoked Oak", "Emperador Marble", "Champagne Leather", "Architectural Bronze"],
    summary:
      "Suspended sixty stories above Manhattan, this double-height residence pairs an acoustic curved smoked-oak canopy with panoramic bronze-framed glass overlooking the glowing skyline.",
    architectNote:
      "A quiet obsidian haven above the velocity of the city — calibrated with circadian cove light and monolithic marble craft.",
    image: "/images/project-penthouse.jpg",
    imageAlt:
      "Urban Penthouse in New York at blue hour with soaring bronze-framed skyline windows, curved smoked-oak ceiling canopy, and dark marble hearth",
  },
];

export const PROCESS_PHASES: ProcessPhase[] = [
  {
    id: "discover",
    index: "01",
    title: "Discover",
    subtitle: "Listening to space, ritual, and horizon",
    description:
      "Every commission begins with deep architectural immersion — studying solar orientation, structural bones, tactile preferences, and the quiet rituals of how you inhabit space.",
    deliverables: ["Site & Daylight Audit", "Lifestyle Choreography", "Sensory Material Brief"],
    duration: "Weeks 01 — 03",
    tone: "#0A0908",
    image: "/images/process-discover.jpg",
    imageAlt:
      "Architectural atelier material study featuring travertine, brushed bronze, fluted walnut, linen fabric, and spatial line drawings under warm grazing light",
  },
  {
    id: "concept",
    index: "02",
    title: "Concept",
    subtitle: "Sculpting volume, curve, and atmosphere",
    description:
      "We translate intuition into spatial geometry — defining curved portals, luminous coves, and curated stone-and-timber dialogues that anchor the emotional resonance of the architecture.",
    deliverables: ["Spatial Narrative", "Lighting Architecture", "Physical Material Boards"],
    duration: "Weeks 04 — 08",
    tone: "#0E0C0A",
    image: "/images/process-concept.jpg",
    imageAlt:
      "Minimalist concept gallery with monumental curved fluted walnut archway outlined by warm golden LED halo light and sculptural cream armchair",
  },
  {
    id: "design",
    index: "03",
    title: "Design",
    subtitle: "Millimeter precision in every shadow gap",
    description:
      "Every recessed bronze reveal, custom millwork joint, acoustic panel, and monolithic stone vein is engineered to architectural tolerances alongside master craftspeople.",
    deliverables: ["Technical Joinery Drawings", "Bespoke Furniture Fabrication", "Lighting Control Specs"],
    duration: "Weeks 09 — 16",
    tone: "#120F0C",
    image: "/images/process-design.jpg",
    imageAlt:
      "Close-up precision architectural detailing of curved microcement wall, brushed champagne-bronze shadow-gap trim, and fluted smoked walnut",
  },
  {
    id: "build",
    index: "04",
    title: "Build",
    subtitle: "Orchestrating execution into living permanence",
    description:
      "From structural realization to final twilight lighting calibration and bespoke styling, our directors shepherd the site until every threshold feels calm, effortless, and timeless.",
    deliverables: ["On-Site Art Direction", "Artisan Installation", "Twilight Lighting Calibration"],
    duration: "Handover & Curation",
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
  socials: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "Behance", href: "https://behance.net" },
    { label: "Pinterest", href: "https://pinterest.com" },
    { label: "LinkedIn", href: "https://linkedin.com" },
  ],
} as const;
