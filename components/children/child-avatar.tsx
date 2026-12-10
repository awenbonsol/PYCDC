import { cn, initials, programGradient } from "@/lib/utils";
import type { ChildListItem } from "@/lib/types";

const SIZES = {
  sm: "size-10 rounded-xl text-xs",
  md: "size-12 rounded-xl text-sm",
  xl: "size-20 rounded-2xl text-xl sm:size-24",
} as const;

export function ChildAvatar({
  child,
  size = "sm",
  className,
}: {
  child: Pick<ChildListItem, "firstName" | "lastName" | "photoUrl" | "program">;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-linear-to-br font-bold text-white ring-1 ring-black/5",
        programGradient(child.program),
        SIZES[size],
        className,
      )}
    >
      {child.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={child.photoUrl}
          alt={`${child.firstName} ${child.lastName}`}
          className="size-full object-cover"
        />
      ) : (
        initials(child.firstName, child.lastName)
      )}
    </span>
  );
}
