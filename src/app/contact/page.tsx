import type { Metadata } from "next";
import { LongFormInfoPage } from "@/components/content/long-form-info-page";
import { ContactTicketClient } from "@/components/support/contact-ticket-client";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { SITE_SUPPORT_CHANNELS } from "@/lib/content/info-pages";

const page = {
  title: "Contact and Support",
  description: "Reach UnifyPDF support through the ticket system, email, or Instagram. Learn what details help us solve tool, billing, and account issues faster.",
  path: "/contact",
  summary:
    "Use this page when you need help with a broken tool, a poor conversion result, a billing question, or an account issue. The support ticket system is the main route because it keeps the conversation, screenshots, and follow ups in one place. Email and Instagram are available too.",
  intro:
    "Support works best when both sides stay specific. Tell us which tool failed, what file type you used, what you expected to happen, and what actually happened. If a screenshot or file name helps, include it. If the document is sensitive, share only the minimum context needed for us to reproduce the issue.",
  sections: [
    {
      heading: "When to use the ticket system",
      paragraphs: [
        "Use a support ticket for tool failures, billing questions, account problems, file specific bugs, and anything that needs more than one reply. Tickets are easier to track than scattered messages, and they give both you and support a clean history of what was tried.",
        "If you can sign in, tickets should be your first choice. They also support image attachments, which helps when the problem is tied to a visible error, layout issue, or broken output.",
      ],
      bullets: [
        "Failed conversions or downloads",
        "Preview or output quality issues",
        "Billing and plan questions",
        "Account access problems",
      ],
    },
    {
      heading: "What to include in your message",
      paragraphs: [
        "A good support request is short but concrete. Tool name, file type, file size, the exact error, and a screenshot will solve more issues than a long generic complaint.",
        "If the document is sensitive, do not send the full file unless support asks for it. Many issues can be diagnosed from the error text, file type, and a cropped screenshot.",
      ],
      bullets: [
        "Tool name and page URL",
        "Input file type and approximate size",
        "Expected result versus actual result",
        "Screenshot or exact error message",
      ],
    },
    {
      heading: "Reply times and privacy",
      paragraphs: [
        "Response time depends on the issue, but tickets usually move faster than social messages because the context is already in one place. Email is also reliable for anything that needs a written thread.",
        "Please avoid sending passwords or more personal document data than necessary. If a sensitive file is involved, tell us that first so we can help with the safest next step.",
      ],
    },
  ],
  faqs: [
    {
      question: "What is the fastest way to get help?",
      answer: "If you can sign in, open a support ticket. It is the fastest route for anything that needs screenshots, follow up, or account context.",
    },
    {
      question: "Can I contact support without an account?",
      answer: "Yes. You can use the support email or Instagram if you cannot sign in. The ticket system becomes available once you log in.",
    },
    {
      question: "Should I send my original file right away?",
      answer: "Not usually. Start with the tool name, the error, and a screenshot. Support will ask for more only if it is really needed.",
    },
  ],
  internalLinks: [
    { href: "/help-center", label: "Help Center", description: "See the common failure checklist before opening a ticket." },
    { href: "/status", label: "Status page", description: "Check whether there is a current platform wide incident." },
    { href: "/privacy", label: "Privacy policy", description: "Review how support messages and uploaded files are handled." },
  ],
  conclusion:
    "The faster we can identify the real problem, the faster you get back to the document task that actually matters.",
};

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildMetadataWithOverrides({
    title: `${page.title} | UnifyPDF`,
    description: page.description,
    path: page.path,
  });
  return {
    ...meta,
    robots: { index: false, follow: true },
  };
}

export default function ContactPage() {
  return (
    <LongFormInfoPage
      title={page.title}
      path={page.path}
      summary={page.summary}
      intro={page.intro}
      sections={page.sections}
      faqs={page.faqs}
      internalLinks={page.internalLinks}
      supportChannels={SITE_SUPPORT_CHANNELS}
      conclusion={page.conclusion}
    >
      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 sm:p-6">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Support workspace</p>
        <ContactTicketClient embedded />
      </div>
    </LongFormInfoPage>
  );
}
