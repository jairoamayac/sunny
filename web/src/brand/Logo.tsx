import { cn } from "@/lib/utils";

/** App mark: a half sun rising over two lines (public/icon.svg). */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <img src="/icon.svg" width={size} height={size} alt="" aria-hidden draggable={false}
      className={cn("shrink-0", className)} style={{ width: size, height: size, borderRadius: size * 0.28 }} />
  );
}

/** Wordmark: the rising-sun mark + lowercase "sunny". */
export function Wordmark({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <LogoMark size={30} />
      <span className={cn("text-[22px] font-extrabold tracking-[-0.03em] [font-family:Outfit] leading-none relative", light ? "text-paper" : "text-ink")}>
        sunny
      </span>
    </span>
  );
}
