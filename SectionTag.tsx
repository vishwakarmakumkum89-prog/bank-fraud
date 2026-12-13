interface SectionTagProps {
  index: string;
  label: string;
  className?: string;
}

export function SectionTag({ index, label, className = "" }: SectionTagProps) {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <span className="font-mono text-[10px] tracking-[0.2em] text-electric">
        {index}
      </span>
      <span className="h-px w-10 bg-white/20" />
      <span className="eyebrow">{label}</span>
    </div>
  );
}

export function DataLabel({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "observation" | "model" | "demo";
}) {
  const tones = {
    neutral: "border-white/15 text-mist",
    observation: "border-electric/35 text-electric",
    model: "border-violet/35 text-violet",
    demo: "border-signal/35 text-signal",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.2em] ${tones[tone]}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  );
}