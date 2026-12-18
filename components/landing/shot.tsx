import Image from "next/image";
import { cn } from "@/lib/utils";

/** Screenshots of the app at 2x, in /public/images/landing. Width and height in pixels. */
export const SHOTS = {
  dashboard: { width: 2880, height: 1800, themed: true },
  write: { width: 2220, height: 1560, themed: true },
  design: { width: 2300, height: 1500, themed: true },
  send: { width: 2300, height: 1240, themed: true },
  track: { width: 2300, height: 1120, themed: true },
  // Part of an invoice: paper looks the same in both themes
  paid: { width: 1104, height: 744, themed: false },
} as const;

export type ShotName = keyof typeof SHOTS;

interface ShotProps {
  name: ShotName;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  style?: React.CSSProperties;
}

/**
 * A screenshot that follows the theme: the light one in light mode, the dark
 * one in dark mode. The hidden one is lazy, so it isn't downloaded.
 */
export function Shot({ name, alt, sizes, className, priority, style }: ShotProps) {
  const { width, height, themed } = SHOTS[name];
  const common = { width, height, sizes, priority, style, quality: 90 };

  if (!themed) {
    return <Image src={`/images/landing/${name}.webp`} alt={alt} className={className} {...common} />;
  }
  return (
    <>
      <Image src={`/images/landing/${name}-light.webp`} alt={alt} className={cn(className, "dark:hidden")} {...common} />
      <Image
        src={`/images/landing/${name}-dark.webp`}
        alt={alt}
        className={cn(className, "hidden dark:block")}
        {...common}
        priority={false}
      />
    </>
  );
}
