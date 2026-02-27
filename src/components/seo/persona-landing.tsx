import Link from "next/link";

export function PersonaLanding({
  title,
  subtitle,
  bullets,
}: {
  title: string;
  subtitle: string;
  bullets: string[];
}) {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
      <p className="mt-4 max-w-3xl text-lg text-slate-600">{subtitle}</p>
      <ul className="mt-8 space-y-3 text-slate-700">
        {bullets.map((item) => (
          <li key={item} className="rounded-xl border border-slate-200 p-4">
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/merge-pdf" className="rounded-lg bg-slate-900 px-4 py-2 text-white">Merge PDF</Link>
        <Link href="/compress-pdf" className="rounded-lg bg-slate-900 px-4 py-2 text-white">Compress PDF</Link>
        <Link href="/esign-pdf" className="rounded-lg bg-slate-900 px-4 py-2 text-white">eSign PDF</Link>
      </div>
    </main>
  );
}

