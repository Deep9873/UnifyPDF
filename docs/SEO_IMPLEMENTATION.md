# UnifyPDF SEO Architecture

## Folder structure

```text
src/
  app/
    [toolSlug]/page.tsx
    blog/[slug]/page.tsx
    og/[...slug]/route.tsx
    robots.ts
    sitemap.ts
    best-alternative-to-ilovepdf/page.tsx
    smallpdf-vs-unifypdf/page.tsx
    adobe-acrobat-vs-unifypdf/page.tsx
    how-to-merge-pdf-online-free/page.tsx
    compress-pdf-without-losing-quality/page.tsx
    for-students/page.tsx
    for-businesses/page.tsx
    for-hr-teams/page.tsx
    for-legal-professionals/page.tsx
  components/seo/
    json-ld.tsx
    tool-seo-page.tsx
    blog-template.tsx
    comparison-template.tsx
    persona-landing.tsx
  lib/seo/
    config.ts
    metadata.ts
    jsonld.ts
    blog.ts
```

## SEO utility functions

- `src/lib/seo/metadata.ts`
  - `buildMetadata()`
  - `buildToolMetadataBySlug()`
  - `absoluteUrl()`
- `src/lib/seo/jsonld.ts`
  - `buildSoftwareApplicationJsonLd()`
  - `buildBreadcrumbJsonLd()`
  - `buildFaqJsonLd()`
  - `buildHowToJsonLd()`
  - `buildReviewJsonLd()`

## Metadata generator

- Tool landing pages use `generateMetadata()` in `src/app/[toolSlug]/page.tsx`.
- Blog, comparison, and persona pages use `buildMetadata()` with canonical, OG, Twitter, robots, and hreflang alternates.

## Dynamic sitemap and robots

- `src/app/sitemap.ts` builds URLs for static pages, tool pages, and blog pages.
- `src/app/robots.ts` allows public pages and blocks:
  - `/admin`
  - `/api/admin`

## JSON-LD implementation

- Tool pages:
  - SoftwareApplication
  - FAQPage
  - HowTo
  - BreadcrumbList
  - Review
- Blog pages:
  - BreadcrumbList
  - Article
- Comparison pages:
  - FAQPage

## Internal linking

- Tool landing template auto-links related tools from `TOOL_SEO_ENTRIES`.
- Blog and comparison templates include CTA links to high-intent tools.

## Core Web Vitals optimizations

- Root preload/preconnect in `src/app/layout.tsx`:
  - font preconnect
  - logo preload
- Blog hero image uses `next/image` with lazy loading.
- Dynamic route segmentation provides code splitting for SEO pages.

## Deployment instructions

1. Set production `NEXT_PUBLIC_APP_URL` in environment.
2. Run:
   - `npm run build`
   - `npm run start`
3. Validate:
   - `/robots.txt`
   - `/sitemap.xml`
   - rich results via Google Rich Results Test
4. Submit sitemap in Google Search Console and Bing Webmaster Tools.
5. Monitor:
   - index coverage
   - Core Web Vitals
   - top query growth for competitor and tool keywords

