export type ContentSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type InternalLinkItem = {
  href: string;
  label: string;
  description?: string;
};

export type SupportChannel = {
  label: string;
  value: string;
  href?: string;
  description: string;
};
