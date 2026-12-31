"use client";

import React, { useEffect, useState } from "react";
import type { SlideImage } from "@/lib/domainImages";

export function CrossfadeImage({
  images,
  intervalMs = 2800,
  startDelayMs = 0,
  showDots = false,
  className = "",
}: {
  images: SlideImage[];
  intervalMs?: number;
  startDelayMs?: number;
  showDots?: boolean;
  className?: string;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (images.length <= 1) return;

    let timer: ReturnType<typeof setInterval> | null = null;
    const starter = setTimeout(() => {
      setIndex((prev) => (prev + 1) % images.length);
      timer = setInterval(() => {
        setIndex((prev) => (prev + 1) % images.length);
      }, intervalMs);
    }, startDelayMs + intervalMs);

    return () => {
      clearTimeout(starter);
      if (timer) clearInterval(timer);
    };
  }, [images.length, intervalMs, startDelayMs]);

  return (
    <div
      className={`absolute inset-0 z-0 isolate overflow-hidden bg-[#000000] pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {images.map((img, i) => {
        const active = i === index;
        return (
          <img
            key={`${img.src}-${i}`}
            src={img.src}
            alt={img.alt}
            loading={i === 0 ? "eager" : "lazy"}
            decoding="async"
            style={{
              objectPosition: img.objectPosition || "center center",
              transitionProperty: "opacity",
              transitionDuration: "1200ms",
              transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
              willChange: "opacity",
            }}
            className={`absolute inset-0 w-full h-full object-cover ${
              active ? "opacity-100 z-[1]" : "opacity-0 z-0"
            }`}
          />
        );
      })}
      {showDots && images.length > 1 && (
        <div className="absolute bottom-3 right-3 z-[2] flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {images.map((_, i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === index ? "w-4 bg-[#F5F4F4]" : "w-1.5 bg-[#F5F4F4]/45"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
