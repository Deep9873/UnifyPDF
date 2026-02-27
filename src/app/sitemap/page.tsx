import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "Sitemap - UnifyPDF",
    description: "Browse all main pages, tools, blog articles, and resources in the UnifyPDF sitemap.",
    path: "/sitemap",
  });
}

const links = [
  { label: "Homepage", href: "/" },
  { label: "All Tools", href: "/tools" },
  { label: "Pricing", href: "/pricing" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Careers", href: "/careers" },
  { label: "Help Center", href: "/help-center" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
  { label: "XML Sitemap", href: "/sitemap.xml" },
];

export default function SitemapPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold">Sitemap</h1>
      <p className="mt-3 text-slate-600">
        Use this page to navigate major sections quickly. For crawler sitemap, use the XML sitemap link.
      </p>
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {links.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-xl border border-slate-200 p-4 font-semibold text-slate-700 hover:border-slate-400">
            {item.label}
          </Link>
        ))}
      </div>
    </main>
  );
}
