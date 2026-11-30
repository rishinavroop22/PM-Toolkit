"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useProjects } from "@/lib/store/projects";
import { Button, buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/shell/Logo";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { MODULES } from "@/components/shell/nav";

// Phase 0 landing: hero + module cards. Aurora background, parallax preview and the
// animated core-loop ring arrive in Phase 5 (SPEC §8 "Landing page sections").

const HEADLINE = ["Plan", "software", "projects", "with"];

export default function LandingPage() {
  const router = useRouter();
  const loadSample = useProjects((s) => s.loadSample);

  const onLoadSample = () => {
    const id = loadSample();
    toast.success("QuickBite sample project loaded");
    router.push(`/p/${id}`);
  };

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-60"
        style={{
          background:
            "radial-gradient(60% 50% at 30% 0%, color-mix(in srgb, var(--primary) 22%, transparent), transparent 70%), radial-gradient(40% 40% at 75% 10%, color-mix(in srgb, var(--primary-2) 14%, transparent), transparent 70%)",
        }}
      />

      <header className="relative mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Link href="/projects" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Projects
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative mx-auto max-w-[1200px] px-6">
        <section className="pb-20 pt-20 sm:pt-28">
          <h1 className="max-w-3xl text-[40px] font-semibold leading-[44px] tracking-[-0.03em] sm:text-display">
            {HEADLINE.map((w, i) => (
              <motion.span
                key={w}
                className="mr-[0.25em] inline-block"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: "easeOut", delay: i * 0.06 }}
              >
                {w}
              </motion.span>
            ))}
            <motion.span
              className="text-gradient inline-block"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut", delay: HEADLINE.length * 0.06 }}
            >
              confidence.
            </motion.span>
          </h1>
          <motion.p
            className="mt-5 max-w-2xl text-[16px] leading-[26px] text-muted"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.4 }}
          >
            Estimate with function points and COCOMO-II, schedule with the critical path, plan risks, track
            earned value and measure quality — in one lightweight tool. AI suggests, formulas calculate, you
            approve.
          </motion.p>
          <motion.div
            className="mt-8 flex flex-wrap gap-3"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.5 }}
          >
            <Link href="/projects" className={buttonVariants({ variant: "primary", size: "lg" })}>
              Open toolkit <ArrowRight />
            </Link>
            <Button size="lg" onClick={onLoadSample}>
              <Sparkles /> Load sample project
            </Button>
          </motion.div>
        </section>

        <section aria-label="Modules" className="grid gap-4 pb-24 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.filter((m) => ["estimation", "schedule", "risks", "metrics"].includes(m.key)).map((m, i) => {
            const Icon = m.icon;
            return (
              <motion.div
                key={m.key}
                className="card p-5 transition-transform duration-150 hover:-translate-y-px"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.6 + i * 0.04 }}
              >
                <span
                  className="grid size-9 place-items-center rounded-lg"
                  style={{ color: m.accent, background: `color-mix(in srgb, ${m.accent} 12%, transparent)` }}
                >
                  <Icon className="size-[18px]" />
                </span>
                <h2 className="mt-4 text-h3">{m.label}</h2>
                <p className="mt-1 text-muted">{m.blurb}</p>
              </motion.div>
            );
          })}
        </section>
      </main>

      <footer className="relative border-t border-border">
        <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-2 px-6 py-6 text-small font-normal text-muted">
          <span>22CS710 Software Project Management · Team: Member 1, Member 2, Member 3, Member 4</span>
          <span>
            Techniques from Pressman &amp; Maxim, <em>Software Engineering: A Practitioner&apos;s Approach</em>, 8th ed.
          </span>
        </div>
      </footer>
    </div>
  );
}
