import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { TraceMark } from "../ui/Loader";

const LINKS = [
  { label: "Story", href: "#scale", index: "01" },
  { label: "Pour", href: "#pour", index: "02" },
  { label: "Data", href: "#explore", index: "03" },
  { label: "Method", href: "#method", index: "04" },
];

export function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const goTo = (href: string) => {
    setOpen(false);
    window.setTimeout(() => {
      document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[80] transition-colors duration-500 ${
          scrolled ? "border-b border-white/[0.07] bg-ink/70 backdrop-blur-xl" : "border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between px-6 md:px-10">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="group flex items-center gap-3"
            data-hover
            aria-label="TRACE — back to top"
          >
            <TraceMark className="h-[18px] w-7 text-silver transition-colors group-hover:text-electric" />
            <span className="font-display text-[13px] font-medium tracking-[0.34em]">
              TRACE
            </span>
          </a>

          <nav className="hidden items-center gap-9 md:flex" aria-label="Primary">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  goTo(link.href);
                }}
                className="group flex items-baseline gap-2 text-[12px] tracking-wide text-mist transition-colors hover:text-silver"
                data-hover
              >
                <span className="font-mono text-[9px] text-faint transition-colors group-hover:text-electric">
                  {link.index}
                </span>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-4 md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-electric" />
            <span className="eyebrow">Static dataset · Not live</span>
          </div>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center text-silver md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            data-hover
          >
            <Menu size={20} strokeWidth={1.4} />
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        className={`fixed inset-0 z-[95] flex flex-col bg-ink transition-[clip-path] duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] md:hidden ${
          open ? "[clip-path:inset(0_0_0_0)]" : "[clip-path:inset(0_0_100%_0)]"
        }`}
        aria-hidden={!open}
      >
        <div className="flex h-[72px] items-center justify-between px-6">
          <span className="font-display text-[13px] font-medium tracking-[0.34em]">
            TRACE
          </span>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center text-silver"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} strokeWidth={1.4} />
          </button>
        </div>
        <nav className="flex flex-1 flex-col justify-center gap-2 px-6" aria-label="Mobile">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                goTo(link.href);
              }}
              className="flex items-baseline justify-between border-b border-white/[0.08] py-5"
            >
              <span className="font-display text-4xl font-light text-silver">
                {link.label}
              </span>
              <span className="eyebrow">{link.index}</span>
            </a>
          ))}
        </nav>
        <div className="flex items-center justify-between px-6 py-8">
          <span className="eyebrow">Kaggle · ULB · Sept 2013</span>
          <ArrowUpRight size={16} className="text-faint" />
        </div>
      </div>
    </>
  );
}