import Link from "next/link";
import { ArrowRight, Clock, Shield, Zap } from "lucide-react";

export function HomeHero() {
  return (
    <section className="relative flex min-h-[82vh] items-center justify-center overflow-hidden pt-24">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(250,174,123,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(67,35,113,0.12),transparent_34%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-4 py-2 text-xs font-black uppercase tracking-wider text-brand-primary">
          Fast PDF workflows for real document work
        </div>

        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl md:text-7xl">
          Free PDF tools online
          <br />
          <span className="gradient-text">for work that needs to move</span>
        </h1>

        <p className="mx-auto mt-6 max-w-3xl text-lg text-gray-600 sm:text-xl">
          Merge, split, compress, convert, sign, and secure PDFs in a cleaner workflow built for students, operations teams, and everyday document tasks.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/tools"
            className="group flex items-center gap-2 rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-8 py-4 text-base font-semibold text-white transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#432371]/25"
          >
            Explore All Tools
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="/best-free-pdf-tools-in-2026"
            className="rounded-xl border border-gray-200 bg-white px-8 py-4 text-base font-semibold text-gray-700 transition-all hover:-translate-y-0.5 hover:border-orange-100 hover:shadow-lg"
          >
            Compare PDF platforms
          </Link>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500">
          {[
            { icon: Shield, label: "Encrypted transfer" },
            { icon: Clock, label: "Auto-delete after processing" },
            { icon: Zap, label: "Task-first PDF workflows" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2">
              <Icon className="h-4 w-4 text-brand-secondary" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
