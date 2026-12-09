import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";

type PhotoGalleryProps = {
  rawUrls: string;
  title: string;
  onOpenImage: (src: string, title: string) => void;
  compact?: boolean;
};

export function splitImageUrls(rawUrls: string): string[] {
  if (!rawUrls) return [];
  const parts = String(rawUrls)
    .split(/[,\n|]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const unique: string[] = [];
  for (const part of parts) {
    if (!unique.includes(part)) {
      unique.push(part);
    }
  }
  return unique;
}

export function PhotoGallery({
  rawUrls,
  title,
  onOpenImage,
  compact = false,
}: PhotoGalleryProps) {
  const urls = splitImageUrls(rawUrls);
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  const visibleUrls = urls.filter((u) => !broken[u]);

  if (!visibleUrls.length) {
    return (
      <div
        className="image-placeholder"
        style={
          compact
            ? { height: "150px", borderRadius: "12px" }
            : { height: "180px", borderRadius: "12px" }
        }
        aria-label="Image unavailable"
      >
        <ImageIcon size={28} />
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        gap: "10px",
        overflowX: "auto",
        scrollSnapType: "x mandatory",
        paddingBottom: visibleUrls.length > 1 ? "4px" : "0",
      }}
    >
      {visibleUrls.map((src, index) => (
        <div
          key={`${src}-${index}`}
          style={{
            position: "relative",
            flex: visibleUrls.length === 1 ? "1 1 100%" : "0 0 84%",
            maxWidth: visibleUrls.length === 1 ? "100%" : "320px",
            scrollSnapAlign: "start",
          }}
        >
          <img
            className="listing-image"
            src={src}
            alt={`${title} (${index + 1})`}
            loading="lazy"
            referrerPolicy="no-referrer"
            style={{
              width: "100%",
              height: compact ? "175px" : "240px",
              objectFit: "cover",
              borderRadius: "12px",
              display: "block",
              cursor: "zoom-in",
            }}
            onClick={(e) => {
              e.stopPropagation();
              onOpenImage(src, `${title} (${index + 1}/${visibleUrls.length})`);
            }}
            onError={() => setBroken((prev) => ({ ...prev, [src]: true }))}
          />
          {visibleUrls.length > 1 && (
            <span
              style={{
                position: "absolute",
                bottom: "8px",
                right: "8px",
                background: "rgba(24, 38, 28, 0.78)",
                color: "#ffffff",
                fontSize: "0.72rem",
                fontWeight: 600,
                padding: "2px 8px",
                borderRadius: "999px",
                pointerEvents: "none",
              }}
            >
              {index + 1} / {visibleUrls.length}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}