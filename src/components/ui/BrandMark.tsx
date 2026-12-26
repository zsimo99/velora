import React from "react";

interface BrandMarkProps {
  className?: string;
}

/**
 * Architectural stepped-portal monogram echoing the triple-halo travertine arch inside the 3D house.
 */
export function BrandMark({ className = "h-6 w-6" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Outer travertine arch portal */}
      <path
        d="M5 27V15C5 8.92487 9.92487 4 16 4C22.0751 4 27 8.92487 27 15V27"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      {/* Stepped inner halo arch */}
      <path
        d="M9.5 27V15.5C9.5 11.9101 12.4101 9 16 9C19.5899 9 22.5 11.9101 22.5 15.5V27"
        stroke="currentColor"
        strokeOpacity="0.62"
        strokeWidth="1.2"
        strokeLinecap="square"
      />
      {/* Architectural V keystone & threshold line */}
      <path
        d="M12.75 15.5L16 23L19.25 15.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 27H28.5"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
    </svg>
  );
}
