import type { CSSProperties } from "react";

type MaskIconProps = { src: string; className?: string };

// STYLEGUIDE "Public Assets": the drawing lives in public/images/icons/. Used as a CSS
// mask over bg-current, so the icon still takes its color from the parent's text color.
// display is inline style so a caller's `inline` class can't drop the icon's size;
// vertical-align matches what Tailwind's base styles give an <svg>.
export function MaskIcon({ src, className = "" }: MaskIconProps) {
  const style: CSSProperties = {
    display: "inline-block",
    verticalAlign: "middle",
    maskImage: `url(${src})`,
    maskRepeat: "no-repeat",
    maskPosition: "center",
    maskSize: "contain",
  };
  return <span aria-hidden="true" className={`bg-current ${className}`} style={style} />;
}
