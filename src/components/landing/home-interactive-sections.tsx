"use client";

import { CTASection, FAQSection, FeatureGrid, HowItWorks, PricingSection, TestimonialsSection } from "@/components/landing/sections";

export function HomeInteractiveSections() {
  return (
    <>
      <FeatureGrid />
      <HowItWorks />
      <TestimonialsSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
    </>
  );
}
