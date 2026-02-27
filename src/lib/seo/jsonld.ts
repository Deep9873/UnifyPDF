import { APP_SOFTWARE_INFO, SITE_URL, type ToolSeoEntry } from "@/lib/seo/config";

export function buildSoftwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    ...APP_SOFTWARE_INFO,
    url: SITE_URL,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.8",
      reviewCount: "1240",
    },
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; item: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((x, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: x.name,
      item: x.item,
    })),
  };
}

export function buildFaqJsonLd(items: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((x) => ({
      "@type": "Question",
      name: x.question,
      acceptedAnswer: { "@type": "Answer", text: x.answer },
    })),
  };
}

export function buildHowToJsonLd(tool: ToolSeoEntry) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: `How to ${tool.name} Online`,
    description: tool.description,
    totalTime: "PT2M",
    step: tool.howTo.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step,
      text: step,
    })),
  };
}

export function buildReviewJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "UnifyPDF",
    review: [
      {
        "@type": "Review",
        author: { "@type": "Person", name: "Michael Chen" },
        reviewRating: { "@type": "Rating", ratingValue: "5" },
        reviewBody: "Fast processing and clean output. Compression and merge tools save hours weekly.",
      },
      {
        "@type": "Review",
        author: { "@type": "Person", name: "Emily Rodriguez" },
        reviewRating: { "@type": "Rating", ratingValue: "5" },
        reviewBody: "Security controls and auto-delete workflow are ideal for sensitive documents.",
      },
    ],
  };
}

