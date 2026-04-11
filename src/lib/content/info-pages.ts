import type { ContentSection, FaqItem, InternalLinkItem, SupportChannel } from "@/lib/content/types";

export type InfoPageKey =
  | "about"
  | "privacy"
  | "cookie-policy"
  | "help-center"
  | "status"
  | "careers"
  | "terms"
  | "gdpr";

export type InfoPageContent = {
  path: string;
  title: string;
  description: string;
  summary: string;
  intro: string;
  sections: ContentSection[];
  faqs?: FaqItem[];
  internalLinks?: InternalLinkItem[];
  supportChannels?: SupportChannel[];
  conclusion?: string;
  noindex?: boolean;
};

export const SITE_SUPPORT_CHANNELS: SupportChannel[] = [
  {
    label: "Support ticket system",
    value: "Open a support ticket",
    href: "/contact",
    description: "Best for tool failures, account issues, billing questions, and anything that needs screenshots or follow up.",
  },
  {
    label: "Support email",
    value: "unifypdfsupport@gmail.com",
    href: "mailto:unifypdfsupport@gmail.com",
    description: "Use email when you need to share context, file names, or reproduction steps outside the app.",
  },
  {
    label: "Instagram",
    value: "@unifypdf",
    href: "https://instagram.com/unifypdf",
    description: "Useful for quick questions and status checks. For anything sensitive, use the ticket system or email instead.",
  },
];

export const INFO_PAGES: Record<InfoPageKey, InfoPageContent> = {
  about: {
    path: "/about",
    title: "About UnifyPDF",
    description: "Learn what UnifyPDF does, who it is for, how browser and server processing differ, and how support and privacy are handled.",
    summary:
      "UnifyPDF is a document workflow product built around practical PDF tasks such as merge, split, compress, convert, sign, protect, and compare. Some tools work fully in your browser, while more demanding tasks use secure server processing. This page explains how that split works, what the product is trying to solve, and how to reach support when you need help.",
    intro:
      "People usually come to UnifyPDF because a PDF task is blocking real work. A job application is too large to upload. A contract packet needs to be merged and sent today. A scanned form needs cleanup before the portal closes. We built the product around those moments, so the workflow stays clear and the result is easy to trust.",
    supportChannels: SITE_SUPPORT_CHANNELS,
    sections: [
      {
        heading: "What UnifyPDF is built for",
        paragraphs: [
          "UnifyPDF is not trying to be a document warehouse or a complicated desktop suite in your browser. The goal is simpler than that. We want common PDF jobs to finish fast, with fewer clicks, cleaner output, and less guesswork for the next person who has to repeat the same task.",
          "That matters for students, operations teams, HR, legal work, sales handoffs, finance, and anyone else who handles documents as part of a real process. A PDF tool is only useful when it removes friction from the workflow around it.",
        ],
        bullets: [
          "Task focused tools for merge, split, compress, convert, sign, protect, redact, and compare work",
          "Clear public routes so users can reach the tool they need without hunting through duplicate pages",
          "A support path that includes tickets, email, and social contact instead of leaving users stuck with a generic error",
        ],
      },
      {
        heading: "Browser side processing and server side processing",
        paragraphs: [
          "Some tools can run fully in the browser. When that happens, your file stays on your device during the main processing step. That is the safest path for privacy sensitive everyday jobs, and we call that out on the relevant tool pages so users know when a workflow can stay local.",
          "Other tasks need server resources because they depend on heavier conversion engines, file packaging, or provider APIs. In those cases, the file is processed through secure transport, handled for the requested task, and then removed through the platform cleanup flow rather than being kept as a document archive.",
        ],
        bullets: [
          "Browser only tools are the best fit when privacy and local control matter most",
          "Server side tools are used when the job needs conversion engines or infrastructure that cannot run reliably in the browser",
          "Tool pages should tell you which processing mode applies before you upload anything important",
        ],
      },
      {
        heading: "Product principles we keep returning to",
        paragraphs: [
          "We try to keep the product honest. If a conversion is likely to be rough, the copy should say so. If a browser only workflow is safer for a certain file type, that should be visible. If a tool depends on an external provider or worker queue, support should be able to trace what happened instead of sending users in circles.",
          "We also care about repeatability. A tool is more useful when a student can use it today, an HR teammate can use it tomorrow, and both get the same basic result without a long explanation. That is why we prefer short, direct task flows over crowded feature screens.",
        ],
      },
      {
        heading: "Support and trust",
        paragraphs: [
          "Support matters more than most software teams admit. When a PDF job fails, the problem is rarely abstract. It is attached to a deadline, a form submission, a client handoff, or a blocked approval. That is why UnifyPDF includes a ticket system, support email, and Instagram support route instead of hiding behind one contact channel.",
          "If you contact support, the fastest way to get help is to share the tool name, the exact error, and whether the file contains anything sensitive. Screenshots help. So do the original file type and the expected output. We do not need the full document unless the issue truly requires it.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does UnifyPDF process every file locally?",
        answer: "No. Some tools work fully in the browser, while others use secure server processing because the workflow depends on heavier conversion or packaging steps.",
      },
      {
        question: "How do I know if a tool is privacy safe for local use?",
        answer: "Browser only tools should be labeled clearly on the relevant pages. If the workflow can stay local, we call that out so you can make the safer choice for sensitive files.",
      },
      {
        question: "What is the best way to contact support?",
        answer: "Use the ticket system first for anything that needs follow up, screenshots, or file details. Email and Instagram are available too, but tickets are the most reliable path.",
      },
    ],
    internalLinks: [
      { href: "/contact", label: "Contact support", description: "Open a ticket or use the support email when something breaks." },
      { href: "/privacy", label: "Privacy policy", description: "Read how files, sessions, and support data are handled." },
      { href: "/best-free-pdf-tools-in-2026", label: "Best free PDF tools in 2026", description: "See how UnifyPDF is positioned against other PDF stacks." },
    ],
    conclusion:
      "A PDF tool earns trust when it is clear about what it does, how it handles files, and how support works when the job goes wrong. That is the standard we are trying to hold across the site.",
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy",
    description: "Plain language privacy details for UnifyPDF covering file processing, accounts, cookies, support, logs, and user choices.",
    summary:
      "This privacy page explains what data UnifyPDF handles, why it is handled, and what choices users have. It covers file processing, account information, operational logs, cookies, support messages, and basic privacy questions in plain language.",
    intro:
      "Privacy policies often become hard to use because they read like a shield instead of a guide. This page is meant to do the opposite. It explains the real product flows behind file handling, account data, support, and abuse prevention so you can make an informed decision before uploading anything important.",
    supportChannels: SITE_SUPPORT_CHANNELS,
    noindex: true,
    sections: [
      {
        heading: "What data the product handles",
        paragraphs: [
          "UnifyPDF may handle several kinds of data depending on the workflow. That can include the files you upload for processing, your account details if you sign in, operational data needed to keep the service stable, and support messages if you contact the team.",
          "The exact data depends on the tool. A browser only workflow can keep the main document processing on your device. A heavier conversion workflow may require secure server side handling for the requested task. Support tickets may include text, screenshots, and limited attachments when you choose to send them.",
        ],
        bullets: [
          "Uploaded files for the requested tool action",
          "Account basics such as email, sign in method, and plan state when you register",
          "Operational logs used for error tracking, abuse prevention, and service reliability",
          "Support ticket messages and attachments when you choose to contact us",
        ],
      },
      {
        heading: "How file processing works",
        paragraphs: [
          "Files are handled for the purpose of completing the action you request. That can include merging, splitting, compression, conversion, signing, protecting, comparing, or another supported PDF workflow. Files are not meant to live in the product as permanent storage.",
          "When a server side workflow is required, files move through secure transport, are processed for the requested task, and are then removed through cleanup routines rather than kept as a long term archive. If a browser only tool can handle the task locally, the processing should stay on your device instead.",
        ],
      },
      {
        heading: "Accounts, payments, and support records",
        paragraphs: [
          "If you create an account, the product may store the details needed to let you sign in, manage your plan, and understand your account state. That usually means your name, email, authentication provider, subscription status, and related timestamps.",
          "If you contact support, your ticket history can include the subject, message body, timestamps, and any screenshots or images you attach. Those records help the team continue a conversation and avoid asking you to repeat the same problem every time.",
        ],
      },
      {
        heading: "Security, abuse prevention, and logs",
        paragraphs: [
          "The service uses standard web controls such as encrypted transport, session validation, access controls, and request checks. Operational logs are also used to understand failures, rate limit abuse, and processing issues that would otherwise be impossible to diagnose.",
          "No system can promise zero risk. What matters is whether the platform is honest about the controls it uses and whether it limits data handling to what the workflow actually needs. That is the approach we try to follow here.",
        ],
      },
      {
        heading: "Your choices",
        paragraphs: [
          "You can contact support to ask account or privacy questions, and you can decide whether to use browser only tools for certain sensitive workflows. You can also choose not to create an account if a basic free workflow is available without one.",
          "If a request involves sensitive documents, it helps to avoid sending the full file unless support truly needs it. In many cases, the tool name, the file type, the exact error, and a screenshot are enough.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does UnifyPDF keep my files forever?",
        answer: "No. Files are handled for the requested task and are removed through cleanup flows rather than kept as a permanent document archive.",
      },
      {
        question: "Are support screenshots stored?",
        answer: "Support messages and any attachments you choose to send may be kept as part of the ticket conversation so the team can continue helping you.",
      },
      {
        question: "Can I avoid server processing?",
        answer: "For some workflows, yes. Browser only tools are the best option when local processing is available and fits your task.",
      },
    ],
    internalLinks: [
      { href: "/cookie-policy", label: "Cookie policy", description: "See how sessions and browser preferences are handled." },
      { href: "/contact", label: "Contact support", description: "Ask privacy questions or report a document handling concern." },
    ],
    conclusion:
      "The cleanest privacy policy is one that lines up with how the product really works. If a workflow changes, this page should change with it.",
  },
  "cookie-policy": {
    path: "/cookie-policy",
    title: "Cookie Policy",
    description: "Plain language details on how UnifyPDF uses cookies and local storage for sessions, preferences, and product reliability.",
    summary:
      "This page explains how UnifyPDF uses cookies and local storage. The short version is simple: some storage is required for secure sessions and preferences, while optional product behavior uses storage only to keep the site working more smoothly.",
    intro:
      "Cookie policies often sound bigger than they need to. Here is the practical version. The site needs some browser storage to keep people signed in, remember a few interface choices, and protect core routes from abuse. Beyond that, the goal is to keep storage use narrow and understandable.",
    supportChannels: SITE_SUPPORT_CHANNELS,
    noindex: true,
    sections: [
      {
        heading: "Essential cookies and session storage",
        paragraphs: [
          "Some cookies or related browser storage are necessary for the site to function. That includes keeping authenticated sessions active, validating requests, and preventing certain forms of abuse or replay problems.",
          "Without that basic storage, account features such as dashboards, tickets, subscriptions, and some protected actions would stop working or become much less secure.",
        ],
      },
      {
        heading: "Preference storage",
        paragraphs: [
          "The product may store simple interface preferences so your experience is less repetitive. That can include dismissing notices, remembering a preference state, or preserving a small piece of client side behavior that makes the interface easier to use.",
          "These settings are not meant to build an advertising profile. They are there so the product does not feel like it forgets everything the moment you refresh the page.",
        ],
      },
      {
        heading: "Operational and support use",
        paragraphs: [
          "Cookie or session related data may also support security, diagnostics, and support workflows. For example, the system may need session context to show your ticket history or plan information correctly.",
          "If you contact support, storage itself is not the point. The point is to let you stay logged in securely while the team can access the right account context to help you.",
        ],
      },
      {
        heading: "What you can control",
        paragraphs: [
          "You can manage many cookie settings through your browser. Be aware that blocking all storage can log you out, reset preferences, or break account features.",
          "If you want the smallest footprint possible, use browser only tools where available and avoid signing in unless the workflow needs account features such as tickets or subscriptions.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does UnifyPDF use cookies only for tracking?",
        answer: "No. The main use is for sessions, request security, and practical product behavior such as remembering preferences.",
      },
      {
        question: "Can I disable cookies?",
        answer: "You can, but some account and support features may stop working correctly if all storage is blocked.",
      },
    ],
    internalLinks: [
      { href: "/privacy", label: "Privacy policy", description: "See the wider privacy picture beyond cookies and local storage." },
      { href: "/contact", label: "Contact support", description: "Ask questions if a session or account feature is not behaving correctly." },
    ],
    conclusion:
      "Cookie use should be easy to explain. If a storage rule cannot be explained plainly, it should probably be reconsidered.",
  },
  "help-center": {
    path: "/help-center",
    title: "Help Center",
    description: "Get practical help with tools, uploads, conversions, billing, tickets, privacy, and common PDF workflow problems.",
    summary:
      "The Help Center is the plain language support hub for UnifyPDF. It explains what to do when a tool fails, what information support needs, and how to move faster on common problems such as bad conversions, file limits, login issues, or queue delays.",
    intro:
      "Good support starts before a ticket is filed. Most PDF problems fall into a few repeat patterns: the wrong file type, a size limit issue, a private media link, a slow conversion, or output that does not match expectations. This page helps you sort those cases fast.",
    supportChannels: SITE_SUPPORT_CHANNELS,
    noindex: true,
    sections: [
      {
        heading: "Start with the exact tool and the exact error",
        paragraphs: [
          "When something breaks, the fastest route is to identify the tool, the file type, and the exact error message. A vague message like conversion failed is less useful than the real text shown on the page or in the admin aware support flow.",
          "If the issue is repeatable, note whether it happens with one file or every file. That one detail often tells support whether the problem is input specific, provider related, or infrastructure related.",
        ],
        bullets: [
          "Tool name and page URL",
          "Input file type and approximate size",
          "Expected output and actual result",
          "Exact on screen error or screenshot",
        ],
      },
      {
        heading: "Common tool issues and what they usually mean",
        paragraphs: [
          "A file size error usually means the upload or provider limit was reached. A private or restricted media error usually means the URL itself is not publicly downloadable. A bad PDF conversion result often means the source file structure was difficult for the conversion engine rather than the page doing something random.",
          "Preview issues are different again. If a preview fails while the actual file processing works, that often points to a frontend or browser rendering problem rather than a conversion failure.",
        ],
      },
      {
        heading: "Billing, account, and access help",
        paragraphs: [
          "Use the support ticket system for plan, login, or dashboard issues because those problems usually need account context. Email works too, but tickets are easier to track when there is back and forth.",
          "If you cannot sign in, email support with the address connected to the account and a clear description of what step is failing. Do not send passwords. Support does not need them.",
        ],
      },
      {
        heading: "How to make support faster",
        paragraphs: [
          "The fastest tickets usually include a short timeline. Example: I uploaded a 2.8 MB PDF to PDF to Word at 7:40 PM, saw a timeout message, retried once, then got a low quality output. That kind of detail helps support narrow the problem quickly.",
          "If the file is sensitive, do not attach it unless support asks for it. A cropped screenshot, file type, and reproduction steps are often enough to start.",
        ],
      },
    ],
    faqs: [
      {
        question: "What is the best support channel for a tool failure?",
        answer: "Use the ticket system first if you can sign in. It keeps the issue, screenshots, and replies in one place.",
      },
      {
        question: "Should I send the original file right away?",
        answer: "Not unless the issue clearly needs it. Start with the tool name, file type, error text, and a screenshot.",
      },
      {
        question: "Where do I ask billing questions?",
        answer: "Use a support ticket or email so the team can look at the correct account context.",
      },
    ],
    internalLinks: [
      { href: "/contact", label: "Support tickets", description: "Open a new ticket or follow an existing thread." },
      { href: "/status", label: "Status page", description: "Check whether there is a known incident before opening a ticket." },
      { href: "/privacy", label: "Privacy policy", description: "Review file handling and support data details." },
    ],
    conclusion:
      "The goal of support is not just to answer questions. It is to help you finish the blocked task with as little repeat work as possible.",
  },
  status: {
    path: "/status",
    title: "Status",
    description: "What the UnifyPDF status page means, how incidents are handled, and what to do if a tool is failing only for you.",
    summary:
      "The status page is the place to check whether a failure is platform wide or specific to your file, account, or browser. It should help users understand the difference between an incident and a local problem, not just show a generic green badge.",
    intro:
      "Status pages are only useful when they answer a basic question: is the platform failing for everyone, or is this problem just happening to me? This page explains how to think about that split and what to do next.",
    supportChannels: SITE_SUPPORT_CHANNELS,
    noindex: true,
    sections: [
      {
        heading: "What the status page is for",
        paragraphs: [
          "Use the status page to check for known incidents involving core uploads, worker based conversion routes, account systems, or support infrastructure. If there is a live incident, the goal is to say so clearly instead of making every user rediscover the same issue in isolation.",
          "If the status page looks normal but your file still fails, the issue is more likely to be input specific, browser specific, or tied to an external provider used by that workflow.",
        ],
      },
      {
        heading: "What normal service does and does not mean",
        paragraphs: [
          "A normal status badge does not guarantee every input file will succeed. PDF conversion, uploads, media downloads, and scans can still fail because of file structure, restrictions, provider limits, or unsupported formats.",
          "What normal service does mean is that there is no known broad outage affecting the majority of users at that moment.",
        ],
      },
      {
        heading: "When to open a ticket anyway",
        paragraphs: [
          "Open a ticket when the same issue repeats, when output quality is clearly wrong, or when a business critical workflow is blocked. That is true even if the public status page shows everything as operational.",
          "A ticket is also the right move when a problem involves billing, account access, or a file that needs private discussion rather than public status messaging.",
        ],
      },
    ],
    internalLinks: [
      { href: "/contact", label: "Contact support", description: "Report a repeatable issue that still needs investigation." },
      { href: "/help-center", label: "Help Center", description: "See the checklist support uses for common failures." },
    ],
    conclusion:
      "A good status page sets expectations, but it should never replace direct support when a real workflow is still blocked.",
  },
  careers: {
    path: "/careers",
    title: "Careers",
    description: "Learn how UnifyPDF handles hiring updates, what kinds of roles may open in the future, and where to follow for announcements.",
    summary:
      "This careers page explains the current hiring status at UnifyPDF and what kinds of roles may appear as the product grows. It is also the right place to understand where future role updates will be announced.",
    intro:
      "A careers page should not pretend there is a hiring pipeline when there is not one. Right now the honest answer is simple: there are no public openings at this moment. This page exists so visitors know that clearly and know where to watch for future updates.",
    supportChannels: SITE_SUPPORT_CHANNELS,
    noindex: true,
    sections: [
      {
        heading: "Current hiring status",
        paragraphs: [
          "UnifyPDF does not have active public openings right now. If that changes, this page will be updated first so people are not left guessing whether a role is still live somewhere else on the internet.",
          "For now, please do not send speculative job applications through support channels that are meant for user issues. That slows down support for people whose document workflow is blocked.",
        ],
      },
      {
        heading: "What roles may appear later",
        paragraphs: [
          "If hiring opens later, the most likely areas are product engineering, backend systems, reliability, design, content, and growth. The exact mix depends on what the product needs at that time, not on a generic hiring page promise.",
          "The strongest fit will usually be people who care about product clarity, workflow quality, and building tools that remove friction from real document work.",
        ],
      },
      {
        heading: "How to stay updated",
        paragraphs: [
          "The simplest way is to check this page again later or follow the official Instagram account for product updates. If future openings are published, they should link back here or to an official application route rather than to an unofficial repost.",
          "If you want to understand the product better before roles open, the About page and the comparison or audience pages give a clearer view of how the platform is positioned and who it serves.",
        ],
      },
    ],
    internalLinks: [
      { href: "/about", label: "About UnifyPDF", description: "Understand the product, workflow focus, and support philosophy." },
      { href: "https://instagram.com/unifypdf", label: "Instagram @unifypdf", description: "Follow for product updates and future announcements." },
    ],
    conclusion:
      "No public opening is still a useful answer when it is clear, honest, and easy to verify. That is what this page is for.",
  },
  terms: {
    path: "/terms",
    title: "Terms of Service",
    description: "Plain language terms for using UnifyPDF, including acceptable use, accounts, subscriptions, support, and service limits.",
    summary:
      "These terms explain the basic rules for using UnifyPDF. They cover acceptable use, account responsibilities, subscription context, service limits, support, and the fact that users should keep their own copies of important files.",
    intro:
      "Terms of service should be readable enough that someone can understand the practical rules without hiring a translator for every paragraph. This page is not trying to make document processing sound more dramatic than it is. It is here to explain the boundaries of the product clearly.",
    supportChannels: SITE_SUPPORT_CHANNELS,
    noindex: true,
    sections: [
      {
        heading: "Using the service",
        paragraphs: [
          "UnifyPDF provides online PDF and document workflow tools. That includes tasks such as merge, split, compress, convert, sign, protect, compare, and related actions. The service may change over time as tools improve or processing routes are updated.",
          "You are responsible for using the tools lawfully and only with files you have the right to handle. The service is not meant for abuse, malware delivery, unauthorized access attempts, or anything else that attacks the platform or other users.",
        ],
      },
      {
        heading: "Accounts, plans, and limits",
        paragraphs: [
          "Some features depend on signing in or being on a paid plan. If you create an account, you are responsible for keeping your login details safe and your account information accurate enough for support and billing to work properly.",
          "Plan features, quotas, and provider backed workflows may change as the product evolves. If a limit matters for your workflow, it is a good idea to check the live product or pricing page rather than relying on an old screenshot.",
        ],
      },
      {
        heading: "Files and output responsibility",
        paragraphs: [
          "You should keep original copies of important files before processing them. Even when a tool works as intended, document workflows can still go wrong because of source quality, unsupported structures, or provider limitations.",
          "That does not mean the product should hide behind disclaimers. It means users should keep good workflow hygiene too, especially for legal, academic, financial, or other time sensitive records.",
        ],
      },
      {
        heading: "Support, availability, and limits of liability",
        paragraphs: [
          "The service is provided on an as available basis. We try to keep it stable, transparent, and supportable, but there may be outages, provider issues, queue delays, or output limitations that affect certain workflows.",
          "If a tool fails, the right path is support first. For terms related concerns, you can also use the listed support channels. As with most web services, liability is limited to the extent allowed by law.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I use UnifyPDF for business files?",
        answer: "Yes, as long as you have the right to process those files and the workflow fits the service limits and features available to your plan.",
      },
      {
        question: "Should I keep backups of important files?",
        answer: "Yes. You should always keep the original copy of important documents before using any processing tool.",
      },
    ],
    internalLinks: [
      { href: "/privacy", label: "Privacy policy", description: "Review how data and file handling work alongside these terms." },
      { href: "/contact", label: "Contact support", description: "Ask a policy or account question through the official support channels." },
    ],
    conclusion:
      "The main point of these terms is simple: use the product responsibly, keep your original files, and contact support when something needs human help.",
  },
  gdpr: {
    path: "/gdpr",
    title: "GDPR and data requests",
    description: "A plain language overview of GDPR related questions, data requests, support paths, and what information helps us handle a request correctly.",
    summary:
      "This page explains how GDPR related requests should be handled for UnifyPDF users. It is a practical guide for account, support, and privacy questions rather than a claim that every workflow is local or that every document stays stored in the same way.",
    intro:
      "People usually arrive on a GDPR page with a simple question hidden inside a legal label. What data do you have about me? How do I contact you about it? What happens to my support messages or uploaded files? This page is meant to answer those questions in plain language.",
    supportChannels: SITE_SUPPORT_CHANNELS,
    noindex: true,
    sections: [
      {
        heading: "What kind of request this page is for",
        paragraphs: [
          "Use this page when your question is about personal data, account data, support messages, or file handling in relation to your privacy rights. It is not the best page for a conversion bug or a media downloader issue unless that problem is tied directly to a privacy concern.",
          "For standard product issues, the support ticket system is still the fastest place to start. For privacy requests, email can also work well because it creates a clear written trail.",
        ],
      },
      {
        heading: "What information helps us respond",
        paragraphs: [
          "If you need to make a privacy or access request, include the email connected to your account if you have one, the type of request, and enough context for the team to identify the relevant records. That can include support ticket IDs or the date range of the activity you are asking about.",
          "Do not send passwords or more document data than necessary. In many cases, the right account email and a clear request description are enough to begin.",
        ],
        bullets: [
          "Account email if applicable",
          "Type of request, such as access, correction, or deletion",
          "Relevant ticket IDs or dates if your request is tied to a support interaction",
        ],
      },
      {
        heading: "What the response process looks like",
        paragraphs: [
          "A request may require identity checks, account lookups, and a review of the systems involved. The exact timing depends on the request scope and what data needs to be reviewed.",
          "The product should not promise a magic one click answer for every privacy request. The goal is to respond clearly, verify the right person, and handle the request with appropriate care.",
        ],
      },
      {
        heading: "How this connects to the main privacy page",
        paragraphs: [
          "The privacy policy explains the normal handling of files, accounts, cookies, support, and logs. This page is narrower. It exists to explain how to raise a privacy rights question when you need an actual response rather than general information.",
          "If you are trying to decide whether a workflow is privacy safe before using it, start with the Privacy page and the tool page. If you already need a rights related response, use the contact channels listed here.",
        ],
      },
    ],
    faqs: [
      {
        question: "Where should I send a GDPR related request?",
        answer: "The clearest route is the support email or the support ticket system, depending on whether you need account context or a written privacy request trail.",
      },
      {
        question: "Should I send the original file with my privacy request?",
        answer: "Usually no. Start with the account email, the request type, and only the context needed to identify the relevant records.",
      },
    ],
    internalLinks: [
      { href: "/privacy", label: "Privacy policy", description: "Read the broader file, support, and cookie handling details first." },
      { href: "/contact", label: "Contact support", description: "Use the official support routes for account and privacy questions." },
    ],
    conclusion:
      "Privacy requests are easier to handle well when both sides stay specific. Clear context beats legal sounding filler every time.",
  },
};
