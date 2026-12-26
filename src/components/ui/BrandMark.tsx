import React from "react";

interface BrandMarkProps {
  className?: string;
}

/**
 * Minimal geometric architectural emblem inspired by curved stone vaults and fluted forms.
 */
export function BrandMark({ className = "h-6 w-6" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M16 3C11.8 6.8 9.2 11.7 9.2 17.3C9.2 21.8 12.1 25.4 16 28.5C19.9 25.4 22.8 21.8 22.8 17.3C22.8 11.7 20.2 6.8 16 3Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path
        d="M5.5 11.8C5.2 18.6 8.9 24.4 15.2 27.9C11.1 23.8 9.2 19.6 9.8 14.3C8.5 13.1 7.1 12.3 5.5 11.8Z"
        fill="currentColor"
        fillOpacity="0.52"
      />
      <path
        d="M26.5 11.8C24.9 12.3 23.5 13.1 22.2 14.3C22.8 19.6 20.9 23.8 16.8 27.9C23.1 24.4 26.8 18.6 26.5 11.8Z"
        fill="currentColor"
        fillOpacity="0.52"
      />
    </svg>
  );
}

