import Image from "next/image";

import { DateStamp } from "@/features/home/components/date-stamp";

export type MediaRatio = "hero" | "card" | "thumb";

const ratioClasses: Record<MediaRatio, string> = {
  hero: "aspect-4/3 md:aspect-video",
  card: "aspect-3/2",
  thumb: "aspect-square",
};

type MediaFrameProps = {
  src?: string;
  alt: string;
  ratio: MediaRatio;
  /** Responsive width hint for `next/image`; required when the image fills. */
  sizes: string;
  /** Used by the no-image fallback. */
  date?: { startsAt: string; timeZone: string };
  /** True only for the home hero. */
  preload?: boolean;
  /** Controls when the image should start loading. */
  loading?: "eager" | "lazy";
};

/**
 * Reserved image slot. Missing sources render the Concrete field with the
 * date stamp in Brand Ink, bottom-left, and no icon.
 */
export function MediaFrame({
  src,
  alt,
  ratio,
  sizes,
  date,
  preload = false,
  loading = "lazy",
}: MediaFrameProps) {
  return (
    <div
      className={`bg-concrete relative overflow-hidden ${ratioClasses[ratio]}`}
      data-ratio={ratio}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          loading={loading}
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-end justify-start" data-slot="media-fallback">
          {date ? (
            <DateStamp
              startsAt={date.startsAt}
              timeZone={date.timeZone}
              compact={ratio === "thumb"}
              tone="ink"
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
