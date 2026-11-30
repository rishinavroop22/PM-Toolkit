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
import { HeroPreview } from "@/components/landing/HeroPreview";
import { ModuleCards } from "@/components/landing/ModuleCards";
import { AISection } from "@/components/landing/AISection";
import { CoreLoopRing } from "@/components/landing/CoreLoopRing";

const HEADLINE = ["Plan", "software", "projects", "with"];
const ease = [0.22, 1, 0.36, 1] as const;

export default function LandingPage() {
  const router = useRouter();
  const loadSample = useProjects((s) => s.loadSample);

  const onLoadSample = () => {
    const id = loadSample();
    toast.success("QuickBite sample project loaded");
    router.push(`/p/${id}`);
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[900px] overflow-hidden">
        <div className="landing-aurora" />
        <div className="landing-grid" />
      </div>

      <header className="relative mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav aria-label="Site" className="flex items-center gap-2">
          <Link href="/projects" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Projects
          </Link>
          <ThemeToggle />
        </nav>
      </header>

      <main className="relative mx-auto max-w-[1200px] px-4 sm:px-6">
        <section className="grid items-center gap-12 pb-16 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:pb-24">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-1 text-small text-muted backdrop-blur"
            >
              <span className="size-1.5 rounded-full bg-success" /> Runs in your browser · data stays on your device
            </motion.p>
            <h1 className="max-w-3xl text-[40px] font-semibold leading-[44px] tracking-[-0.03em] sm:text-display">
              {HEADLINE.map((w, i) => (
                <motion.span
                  key={w}
                  className="mr-[0.25em] inline-block"
                  initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.5, ease, delay: 0.08 + i * 0.07 }}
                >
                  {w}
                </motion.span>
              ))}
              <motion.span
                className="text-gradient inline-block"
                initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.5, ease, delay: 0.08 + HEADLINE.length * 0.07 }}
              >
                confidence.
              </motion.span>
            </h1>
            <motion.p
              className="mt-5 max-w-xl text-[16px] leading-[26px] text-muted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.45 }}
            >
              Estimates, schedules, risks and progress usually live in five different spreadsheets. PM Toolkit puts the textbook techniques —
              function points, COCOMO-II, the critical path, RMMM and earned value — in one place, with the working shown.
            </motion.p>
            <motion.div
              className="mt-8 flex flex-wrap gap-3"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.55, ease }}
            >
              <Link href="/projects" className={buttonVariants({ variant: "primary", size: "lg" })}>
                Open toolkit <ArrowRight />
              </Link>
              <Button size="lg" onClick={onLoadSample}>
                <Sparkles /> Load sample project
              </Button>
            </motion.div>
          </div>
          <HeroPreview />
        </section>

        <ModuleCards />
        <AISection />
        <CoreLoopRing />

        <section className="my-16 overflow-hidden rounded-2xl border border-border bg-surface p-8 text-center sm:p-12">
          <h2 className="text-h1">See it with a real project</h2>
          <p className="mx-auto mt-2 max-w-xl text-muted">QuickBite is a fully worked example: estimates, a schedule running behind, risks, a quote and metrics.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="primary" onClick={onLoadSample}>
              <Sparkles /> Load sample project
            </Button>
            <Link href="/projects" className={buttonVariants({ size: "lg" })}>
              Start from scratch
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-border">
        <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-2 px-4 py-6 text-small font-normal text-muted sm:px-6">
          <span>22CS710 Software Project Management · Team: Member 1, Member 2, Member 3, Member 4</span>
          <span>
            Techniques from Pressman &amp; Maxim, <em>Software Engineering: A Practitioner&apos;s Approach</em>, 8th ed.
          </span>
        </div>
      </footer>
    </div>
  );
}
