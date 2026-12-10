import Image from "next/image";

import { cn } from "@/lib/utils";

export function Brand({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white p-1 ring-1 ring-slate-200">
        <Image
          src="/logo.jpeg"
          alt="PYCDC logo"
          width={40}
          height={40}
          className="size-full rounded-lg object-contain"
          priority
        />
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block font-display text-sm font-extrabold tracking-tight text-ink">
            Pulong Yantok
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Child Development Center
          </span>
        </span>
      )}
    </div>
  );
}
