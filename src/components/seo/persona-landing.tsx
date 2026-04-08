import Link from "next/link";

export function PersonaLanding({
  title,
  subtitle,
  bullets,
  workflowSteps,
  relatedLinks,
  useCases,
}: {
  title: string;
  subtitle: string;
  bullets: string[];
  workflowSteps?: string[];
  relatedLinks?: Array<{ href: string; label: string; description: string }>;
  useCases?: string[];
}) {
  const steps = workflowSteps || [
    "Start with the document task that repeats most often for your team.",
    "Choose the shortest workflow that keeps output quality reliable.",
    "Standardize the same path across the team so the next file is easier than the last.",
  ];
  const links = relatedLinks || [
    { href: "/merge-pdf", label: "Merge PDF", description: "Build one clean document from multiple sources." },
    { href: "/compress-pdf", label: "Compress PDF", description: "Make uploads and email handoffs easier." },
    { href: "/esign-pdf", label: "eSign PDF", description: "Complete approvals and signatures faster." },
  ];
  const cases = useCases || bullets;

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
      <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
      <p className="mt-4 max-w-3xl rounded-2xl border border-slate-200 bg-slate-50 p-5 text-lg text-slate-600">{subtitle}</p>

      <section className="mt-8">
        <h2 className="text-2xl font-bold text-slate-900">Why this audience page matters</h2>
        <ul className="mt-4 space-y-3 text-slate-700">
          {bullets.map((item) => (
            <li key={item} className="rounded-xl border border-slate-200 p-4">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold text-slate-900">Recommended workflow</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-slate-700">
          {steps.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold text-slate-900">Common use cases</h2>
        <ul className="mt-4 space-y-3 text-slate-700">
        {cases.map((item) => (
          <li key={item} className="rounded-xl border border-slate-200 p-4">
            {item}
          </li>
        ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold text-slate-900">Related tools</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {links.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-400">
              <p className="font-semibold text-slate-900">{item.label}</p>
              <p className="mt-1 text-sm text-slate-600">{item.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        {links.slice(0, 3).map((item) => (
          <Link key={item.href} href={item.href} className="rounded-lg bg-slate-900 px-4 py-2 text-white">
            {item.label}
          </Link>
        ))}
      </div>
    </main>
  );
}
