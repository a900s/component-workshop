"use client";

import Image from "next/image";

type Props = {
  src: string;
  title: string;
  captions?: string[];
};

/** Small product-style reference photo beside the interactive bench. */
export function PhysicalRef({ src, title, captions = [] }: Props) {
  return (
    <aside className="overflow-hidden rounded-[1.4rem] bg-white shadow-[0_12px_30px_rgba(11,60,70,0.12)] ring-1 ring-black/5">
      <div className="border-b border-black/5 bg-[#f6e2b3]/60 px-4 py-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0b6e6a]">
          實體參考
        </p>
        <p className="font-display text-sm font-semibold text-[#0b3c46]">
          {title}
        </p>
      </div>
      <div className="relative aspect-square bg-[#f3efe6]">
        <Image
          src={src}
          alt={title}
          fill
          className="object-contain p-3"
          sizes="280px"
          priority
        />
      </div>
      {captions.length > 0 ? (
        <ul className="space-y-1 px-4 py-3 text-xs leading-relaxed text-[#0b3c46]/80">
          {captions.map((c) => (
            <li key={c}>· {c}</li>
          ))}
        </ul>
      ) : null}
    </aside>
  );
}
