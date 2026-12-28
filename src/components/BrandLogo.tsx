import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const STUDIO_LOGO_URL =
  "https://storage.googleapis.com/webild/users/user_3O7CKcbCr5scd2lUxJuAQNCyqP5/uploaded-1798488055934-ebud2k10.png";

type BrandLogoProps = {
  src?: string;
  alt?: string;
  loading?: "eager" | "lazy";
  className?: string;
};

/**
 * Renders the District 59 Studios logo cropped to its artwork bounds and adapted
 * for the dark studio surface without a white box: the white canvas inverts to
 * black (screened away), black lettering turns crisp white, and hue-rotate(180deg)
 * preserves the gold equalizer bars and divider.
 */
export default function BrandLogo({
  src = STUDIO_LOGO_URL,
  alt = "District 59 Studios",
  loading = "eager",
  className,
}: BrandLogoProps) {
  return (
    <span className={cn("relative inline-block aspect-[4/3] shrink-0 overflow-hidden", className)}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        className="pointer-events-none absolute left-1/2 top-1/2 h-auto w-[137%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none mix-blend-screen"
        style={{ filter: "invert(1) hue-rotate(180deg) brightness(1.22) contrast(1.08)" }}
      />
    </span>
  );
}
