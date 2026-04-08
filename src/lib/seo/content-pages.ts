export type ContentLandingPage = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  summary: string;
  intro: string;
  steps: string[];
  benefits: string[];
  useCases: string[];
  faqs: Array<{ question: string; answer: string }>;
  internalLinks: Array<{ href: string; label: string }>;
};

export const CONTENT_LANDING_PAGES: ContentLandingPage[] = [
  {
    slug: "merge-scanned-pdf-files-online",
    title: "Merge Scanned PDF Files in Correct Order Online | UnifyPDF",
    description: "Merge scanned PDF files online while preserving order, readability, and upload quality for assignments, records, and document packets.",
    h1: "Merge Scanned PDF Files in Correct Order Online",
    summary: "This page helps you merge scanned PDF files into one clean document. It is useful for students, admin teams, and offices that work with camera scans, paper forms, and multi-part records.",
    intro: "Scanned PDFs usually need two things: the right page order and a final file that stays readable after upload. Use this workflow when you need one clean document instead of a stack of individual scans.",
    steps: [
      "Upload all scanned PDF files in the order you expect them to appear.",
      "Drag the files into the exact sequence you want in the final output.",
      "Run merge and review the preview before sharing the file.",
      "Download the combined PDF for email, portals, or archive use.",
    ],
    benefits: [
      "Keeps multiple scan batches in one organized output file.",
      "Removes the need to rebuild document packets manually.",
      "Works well for bills, forms, case records, and assignment scans.",
    ],
    useCases: ["Student submission packets", "HR onboarding documents", "Vendor invoice bundles"],
    faqs: [
      { question: "Will the merge keep scan quality?", answer: "Yes. Merging combines the existing PDFs without re-photographing pages, so quality stays tied to the original source scans." },
      { question: "Can I fix the order before merging?", answer: "Yes. Reorder the scans before processing so the final PDF matches your required sequence." },
      { question: "Does this work for phone-scanned PDFs?", answer: "Yes. It is designed for common scan app exports as long as the files are already in PDF format." },
    ],
    internalLinks: [
      { href: "/merge-pdf", label: "Merge PDF tool" },
      { href: "/compress-pdf", label: "Compress PDF" },
      { href: "/for-students", label: "PDF tools for students" },
    ],
  },
  {
    slug: "extract-pages-from-pdf-without-changing-formatting",
    title: "Extract Pages from PDF Without Changing Formatting | UnifyPDF",
    description: "Extract PDF pages without changing formatting so reports, contracts, and annexures keep their original look after export.",
    h1: "Extract Pages from PDF Without Changing Formatting",
    summary: "Use this page to pull exact PDF pages into a new file while keeping layout and page appearance intact. It is useful for legal exhibits, invoices, reports, and client-ready subsets.",
    intro: "When you only need part of a larger PDF, extracting the correct pages is better than printing or rebuilding the document manually. The goal is a smaller PDF that still looks like the original.",
    steps: [
      "Upload the source PDF.",
      "Enter the page numbers or ranges you want to keep.",
      "Generate the extracted PDF.",
      "Review the new file and download it.",
    ],
    benefits: [
      "Keeps page layout and formatting consistent with the source PDF.",
      "Reduces file size when you only need selected sections.",
      "Makes it easier to share only the pages that matter.",
    ],
    useCases: ["Contract exhibits", "Board reports", "Exam pages and references"],
    faqs: [
      { question: "Will extracted pages keep their formatting?", answer: "Yes. The output keeps the original PDF pages rather than trying to rebuild them from scratch." },
      { question: "Can I extract non-consecutive pages?", answer: "Yes. You can use page ranges and individual page numbers in one request." },
      { question: "Is extraction better than splitting the whole file?", answer: "Yes if you only need selected pages. Splitting is better when you need many grouped outputs." },
    ],
    internalLinks: [
      { href: "/extract-pages-pdf", label: "Extract Pages tool" },
      { href: "/split-pdf", label: "Split PDF" },
      { href: "/compare-pdf", label: "Compare PDF" },
    ],
  },
  {
    slug: "reduce-pdf-size-for-email-attachment",
    title: "Reduce PDF File Size for Email Attachment Online | UnifyPDF",
    description: "Reduce PDF file size for email attachments so documents send cleanly without bouncing on mailbox limits.",
    h1: "Reduce PDF File Size for Email Attachment Online",
    summary: "This page helps you shrink PDFs so they are easier to send by email. It is useful for resumes, contracts, reports, and scanned files that are too large for common inbox limits.",
    intro: "Email attachment limits are still a practical problem. If a PDF is too large, compression is usually the fastest fix as long as the final file remains readable.",
    steps: [
      "Upload the PDF that is too large for email.",
      "Choose recommended compression or set a target size.",
      "Run compression and review the output quality.",
      "Download the smaller PDF and attach it to your email.",
    ],
    benefits: [
      "Makes large PDFs easier to share over email.",
      "Reduces retry cycles caused by attachment size limits.",
      "Balances file size and readability for practical sending.",
    ],
    useCases: ["Resume submission", "Invoice email workflows", "Signed contract delivery"],
    faqs: [
      { question: "What is a good size target for email?", answer: "It depends on the mail provider, but smaller files usually improve deliverability and forwarding speed." },
      { question: "Will compression ruin readability?", answer: "Recommended compression is designed to reduce size while keeping the file usable for normal reading and sharing." },
      { question: "Should I use target size mode?", answer: "Yes when you have a strict upload or mailbox limit and need more control over the final file size." },
    ],
    internalLinks: [
      { href: "/compress-pdf", label: "Compress PDF tool" },
      { href: "/compress-pdf-without-losing-quality", label: "Compression guide" },
      { href: "/for-businesses", label: "PDF tools for businesses" },
    ],
  },
  {
    slug: "compress-scanned-pdf-for-portal-upload",
    title: "Compress Scanned PDF for Portal Upload | UnifyPDF",
    description: "Compress scanned PDF files for portal upload while keeping text and forms readable enough for verification and review.",
    h1: "Compress Scanned PDF for Portal Upload",
    summary: "Use this page when a scanned PDF is too large for a portal or application system. It is useful for admissions, job applications, vendor onboarding, and government uploads.",
    intro: "Scanned PDFs often become much larger than native PDFs. Compression helps you meet portal limits without having to rescan the entire document set.",
    steps: [
      "Upload the scanned PDF.",
      "Choose a practical compression level or target size.",
      "Run compression and review the readability of text, stamps, and signatures.",
      "Download the optimized PDF and upload it to the portal.",
    ],
    benefits: [
      "Makes scan-heavy PDFs uploadable to strict portals.",
      "Reduces time wasted on repeated failed uploads.",
      "Helps preserve enough quality for verification workflows.",
    ],
    useCases: ["Job portals", "College application systems", "Compliance uploads"],
    faqs: [
      { question: "Are scanned PDFs harder to compress?", answer: "Yes. Image-heavy files usually need more aggressive optimization than text-native PDFs." },
      { question: "Can I target a strict size limit?", answer: "Yes. Target size mode is useful when the portal shows a fixed maximum file size." },
      { question: "How do I know the file is still readable?", answer: "Review the output before upload, especially on text, stamps, signatures, and seals." },
    ],
    internalLinks: [
      { href: "/compress-pdf", label: "Compress PDF tool" },
      { href: "/ocr-pdf", label: "OCR PDF" },
      { href: "/for-students", label: "Student workflows" },
    ],
  },
  {
    slug: "fill-and-sign-pdf-forms-online",
    title: "Fill and Sign PDF Forms Online for Job Applications | UnifyPDF",
    description: "Fill and sign PDF forms online for job applications, onboarding, and approval workflows without printing and rescanning.",
    h1: "Fill and Sign PDF Forms Online for Job Applications",
    summary: "This page helps you complete PDF forms and add signatures without desktop software. It is useful for job applications, onboarding paperwork, declarations, and approval packets.",
    intro: "For most application workflows, the goal is speed and clarity: fill the form, sign it, and send it back in one session. A browser-based workflow reduces printing, rescanning, and last-minute formatting mistakes.",
    steps: [
      "Open the PDF form or upload the document you need to complete.",
      "Add the required text and signature in the correct places.",
      "Review the final document carefully before export.",
      "Download the signed PDF and submit it.",
    ],
    benefits: [
      "Speeds up application and approval workflows.",
      "Avoids printing and rescanning for basic signatures.",
      "Keeps final output in shareable PDF format.",
    ],
    useCases: ["Job applications", "Vendor forms", "Internal approval packets"],
    faqs: [
      { question: "Can I sign a PDF online without Adobe?", answer: "Yes. Browser-based signing is enough for many practical application and approval workflows." },
      { question: "Does this work on mobile?", answer: "Yes. It is designed to work on desktop and mobile screens for quick form completion." },
      { question: "Can I reuse the signed file later?", answer: "Yes. Once downloaded, the signed PDF can be emailed or uploaded anywhere a PDF is accepted." },
    ],
    internalLinks: [
      { href: "/esign-pdf", label: "eSign PDF tool" },
      { href: "/for-students", label: "Student workflows" },
      { href: "/for-businesses", label: "Business workflows" },
    ],
  },
  {
    slug: "best-free-pdf-tools-in-2026",
    title: "Best Free PDF Tools in 2026 | UnifyPDF",
    description: "Compare the best free PDF tools in 2026 by workflow coverage, speed, privacy defaults, and practical day-to-day usability.",
    h1: "Best Free PDF Tools in 2026",
    summary: "This page compares the best free PDF tools for real document work in 2026. It is useful for students, freelancers, and teams choosing a tool stack for everyday PDF tasks.",
    intro: "The best PDF tool is not just the one with the longest feature list. It is the one that handles your actual workflow cleanly: merge, split, compress, convert, sign, and secure files without unnecessary friction.",
    steps: [
      "List the PDF tasks you handle most often.",
      "Compare each platform on speed, privacy, and free-plan limits.",
      "Test your highest-volume workflow with a real file.",
      "Standardize on the tool that reduces the most repeated friction.",
    ],
    benefits: [
      "Gives a practical comparison framework instead of marketing claims.",
      "Helps teams avoid tool lock-in and repeated migration churn.",
      "Highlights where free plans help and where they create friction.",
    ],
    useCases: ["Choosing a tool stack", "Replacing iLovePDF or Smallpdf", "Student or startup budget decisions"],
    faqs: [
      { question: "What matters most in a free PDF tool?", answer: "The biggest factors are workflow coverage, quality, privacy defaults, limits, and reliability under repeated daily use." },
      { question: "Is one tool enough for everything?", answer: "Sometimes, but many teams still choose one primary tool and keep backups for specialized workflows." },
      { question: "Should I choose based on features alone?", answer: "No. Real performance, output quality, and day-to-day usability matter more than feature count alone." },
    ],
    internalLinks: [
      { href: "/ilovepdf-vs-smallpdf-vs-unifypdf", label: "iLovePDF vs Smallpdf vs UnifyPDF" },
      { href: "/adobe-acrobat-vs-unifypdf", label: "Adobe Acrobat vs UnifyPDF" },
      { href: "/tools", label: "All PDF tools" },
    ],
  },
  {
    slug: "ilovepdf-vs-smallpdf-vs-unifypdf",
    title: "iLovePDF vs Smallpdf vs UnifyPDF | UnifyPDF",
    description: "Compare iLovePDF, Smallpdf, and UnifyPDF across speed, output quality, privacy defaults, and free-plan workflow coverage.",
    h1: "iLovePDF vs Smallpdf vs UnifyPDF",
    summary: "This page compares iLovePDF, Smallpdf, and UnifyPDF for real workflows instead of headline marketing claims. It is useful for teams replacing one tool stack or choosing a default PDF platform.",
    intro: "Most people compare PDF platforms only when something starts slowing them down: file limits, output quality, speed, or privacy concerns. Use this page to compare the practical tradeoffs before committing to a new workflow standard.",
    steps: [
      "Compare the tools on your most common PDF workflow first.",
      "Check free-plan limits, queue behavior, and output cleanliness.",
      "Test one conversion workflow and one compression workflow with real files.",
      "Choose the platform that reduces repeated friction for your team.",
    ],
    benefits: [
      "Focuses on practical workflow differences instead of branding.",
      "Helps teams evaluate speed, limits, and privacy together.",
      "Creates a cleaner migration path from tool sprawl to one default stack.",
    ],
    useCases: ["Tool replacement decisions", "Team standardization", "Procurement shortlisting"],
    faqs: [
      { question: "Which tool is best for basic daily PDF work?", answer: "That depends on your priorities, but the right choice is the one that handles your common workflows with the least friction." },
      { question: "Should teams test with real documents first?", answer: "Yes. Real documents reveal layout, performance, and file-limit issues faster than feature tables do." },
      { question: "Is privacy important in the comparison?", answer: "Yes. Privacy defaults, retention, and security clarity should be part of any PDF platform decision." },
    ],
    internalLinks: [
      { href: "/best-free-pdf-tools-in-2026", label: "Best free PDF tools in 2026" },
      { href: "/adobe-acrobat-vs-unifypdf", label: "Adobe Acrobat vs UnifyPDF" },
      { href: "/merge-pdf", label: "Merge PDF" },
    ],
  },
  {
    slug: "is-it-safe-to-use-online-pdf-tools",
    title: "Is It Safe to Use Online PDF Tools for Confidential Files? | UnifyPDF",
    description: "Learn when online PDF tools are safe for confidential files and what privacy, retention, encryption, and workflow checks actually matter.",
    h1: "Is It Safe to Use Online PDF Tools for Confidential Files?",
    summary: "This page explains how to think about privacy and risk when using online PDF tools. It is useful for legal, HR, finance, operations, and anyone handling contracts, identity documents, or sensitive records.",
    intro: "Online PDF tools can be safe, but only when the operator is transparent about encryption, retention, deletion, and access controls. Safety comes from the actual workflow, not from marketing language alone.",
    steps: [
      "Check whether the service uses HTTPS and secure file transfer.",
      "Review file retention, deletion timing, and data handling promises.",
      "Use browser-based or client-side tools where appropriate for sensitive documents.",
      "Limit uploads to what is necessary and review the final output before sharing.",
    ],
    benefits: [
      "Helps teams make safer tool decisions for confidential documents.",
      "Turns vague trust claims into practical evaluation criteria.",
      "Supports better vendor and workflow review decisions.",
    ],
    useCases: ["Legal document handling", "HR forms and IDs", "Finance and contract review"],
    faqs: [
      { question: "Are all online PDF tools equally safe?", answer: "No. Safety depends on encryption, retention, deletion practices, vendor transparency, and how the workflow is implemented." },
      { question: "What should I check first?", answer: "Start with transport security, file deletion timing, and whether the vendor clearly explains how documents are handled." },
      { question: "Should sensitive files always stay local?", answer: "For some workflows, yes. Browser-based or local-first processing is preferable when documents are especially sensitive." },
    ],
    internalLinks: [
      { href: "/protect-pdf", label: "Protect PDF" },
      { href: "/unlock-pdf", label: "Unlock PDF" },
      { href: "/privacy", label: "Privacy policy" },
    ],
  },
];

export const CONTENT_LANDING_PAGE_MAP = new Map(
  CONTENT_LANDING_PAGES.map((page) => [page.slug, page])
);
