import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export function SimpleContentPage({
  title,
  intro,
  points,
}: {
  title: string;
  intro: string;
  points: string[];
}) {
  return (
    <main className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-black text-slate-900">{title}</h1>
        <p className="mt-4 text-slate-600">{intro}</p>
        <ul className="mt-8 space-y-3">
          {points.map((point) => (
            <li key={point} className="rounded-xl border border-slate-200 bg-white p-4 text-slate-700">
              {point}
            </li>
          ))}
        </ul>
      </div>
      <Footer />
    </main>
  );
}

