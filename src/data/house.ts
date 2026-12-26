/** Material notes pinned to real objects. Shown between `from` and `to` on the route. */
export const NOTES = [
  { from: 0.27, to: 0.6, at: [-0.1, 1.05, -9.9], title: "Curved sofa", detail: "Wool bouclé, made in five parts" },
  { from: 0.3, to: 0.52, at: [3.5, 1.7, -6.0], title: "Hanging fireplace", detail: "Blackened steel, open to the room" },
  { from: 0.3, to: 0.56, at: [0.55, 0.42, -6.75], title: "Low table", detail: "Honed travertine" },
  { from: 1.56, to: 1.7, at: [-12.9, 2.32, -7.8], title: "Ring lamp", detail: "Dims with the evening light" },
  { from: 1.6, to: 1.79, at: [-17.8, 1.5, -6.3], title: "Corner glazing", detail: "Faces west, for the last hour of sun" },
  { from: 2.72, to: 2.86, at: [-14.4, 0.85, 2.5], title: "Kitchen island", detail: "Marble, cantilevered over bronze" },
  { from: 2.71, to: 2.84, at: [-15.9, 1.9, 6.1], title: "Tall cabinets", detail: "Smoked walnut, no handles in sight" },
  { from: 4.79, to: 4.88, at: [-47.6, 2.2, -1.7], title: "Stone arch", detail: "Travertine and walnut, lit from inside" },
] as const;

/** Second beat of the dining room: what the studio designs around. */
export const PRINCIPLES = [
  { title: "Light", text: "We plan the evening first. Every lamp, strip and window is placed for how the room feels at dusk." },
  { title: "Material", text: "Stone, timber, wool and bronze. We choose surfaces that look better after ten years of use." },
  { title: "Movement", text: "What you see from each doorway, and where you naturally turn next, is drawn before any furniture." },
] as const;
