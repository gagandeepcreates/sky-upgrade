"use client";

import React from "react";
import { X } from "lucide-react";

export function ImageModal({
  src,
  title,
  onClose,
}: {
  src: string | null;
  title?: string;
  onClose: () => void;
}) {
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-[#000000]/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#F5F4F4] border border-[#988686]/60 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#988686]/40">
          <h3 className="font-display text-sm font-semibold text-[#000000] truncate">
            {title || "Image Preview"}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-[#988686]/25 text-[#5C4E4E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 bg-[#D1D0D0]/60 flex items-center justify-center max-h-[75vh] overflow-auto">
          <img
            src={src}
            alt={title || "Preview"}
            className="max-h-[68vh] w-auto rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}
