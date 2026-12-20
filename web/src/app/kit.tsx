import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";

export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("px-5 pb-32 pt-2 space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300", className)}>{children}</div>;
}

export function Title({ kicker, children, art }: { kicker?: string; children: ReactNode; art?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 pt-2">
      <div>
        {kicker && <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">{kicker}</p>}
        <h1 className="text-[30px] font-semibold leading-[1.05] tracking-[-0.035em] whitespace-pre-line">{children}</h1>
      </div>
      {art && <div className="float -mb-2 shrink-0" style={{ ["--r" as string]: "-6deg" }}>{art}</div>}
    </div>
  );
}

export function Card({ children, className, tone }: { children: ReactNode; className?: string; tone?: "butter" | "peach" | "sky" | "mint" | "lilac" | "ink" }) {
  const tones = {
    butter: "bg-butter", peach: "bg-peach", sky: "bg-sky", mint: "bg-dolar-tint", lilac: "bg-lilac",
    ink: "bg-ink text-paper",
  } as const;
  return <div className={cn("rounded-[24px] p-4", tone ? tones[tone] : "bg-card shadow-[var(--shadow-soft)]", className)}>{children}</div>;
}

export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[13px] text-ink-soft", className)}>{children}</p>;
}

export function Sheet({ open, onOpenChange, title, description, art, children }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; art?: ReactNode; children: ReactNode;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-w-[430px] rounded-t-[28px] bg-paper border-0">
        <DrawerHeader className="text-left flex-row items-center gap-3">
          {art}
          <div>
            <DrawerTitle className="text-[22px] font-semibold tracking-tight">{title}</DrawerTitle>
            {description && <DrawerDescription className="text-ink-soft">{description}</DrawerDescription>}
          </div>
        </DrawerHeader>
        <div className="px-4 pb-8 space-y-4">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}

export function Chips<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-full bg-paper-2 p-1">
      {options.map((o) => (
        <button key={o.id} onClick={() => onChange(o.id)}
          className={cn("flex-1 h-9 rounded-full text-[14px] font-semibold transition-colors", o.id === value ? "bg-ink text-paper shadow" : "text-ink-soft")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
