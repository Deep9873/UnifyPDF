# UnifyPDF

**All-in-one PDF toolkit.** Merge, split, compress, convert, edit, sign and secure PDFs from one clean web app, with a built-in admin panel, support-ticket system and a separate worker for heavy processing.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

---

## Tools (35+)

| Category | Tools |
|----------|-------|
| **Organise** | Merge, Split, Extract pages, Remove pages, Organise pages, Rotate, Crop |
| **Optimise and repair** | Compress, Repair PDF, PDF to PDF/A, OCR, Scan to PDF |
| **Convert to PDF** | Word, PowerPoint, Excel, JPG, HTML |
| **Convert from PDF** | Word, Excel, PowerPoint, JPG, DXF, G-code, HPGL |
| **Edit and secure** | Edit PDF, eSign, Watermark, Page numbers, Redact, Protect (password), Unlock, View / edit metadata, Compare PDFs |
| **Media downloaders** | YouTube, Shorts, Reels, Instagram posts *(only download content you own or have permission to use)* |

## Platform features

- 🌓 Light / dark theme, responsive layout
- 🔐 JWT authentication with optional Google OAuth
- 👤 User dashboard with usage tracking
- 🎫 Support-ticket system (user side and admin side)
- 🛠️ **Admin panel:** users, tools, subscriptions, analytics, errors, files, security, notifications, system settings, content settings and audit logs
- 🔌 API documentation page and external-API call tracking
- 🔍 SEO pages: comparison and "how-to" landing pages, sitemap, `robots`, `llms.txt`, per-audience pages (students, HR, legal, business)
- ⚙️ Separate **worker** process for heavy conversions so the web app stays responsive

## Tech stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling / UI | Tailwind CSS 4, Radix UI, Framer Motion, Lucide icons |
| State | Zustand |
| PDF and documents | pdf-lib, pdfjs-dist, jsPDF, mammoth, pptxgenjs, xlsx, sharp, Tesseract.js, Adobe PDF Services SDK |
| Database | PostgreSQL with Prisma ORM |
| Auth | JWT (+ Google OAuth) |
| Charts | Recharts |

## Getting started

### Prerequisites
- Node.js 20+
- PostgreSQL

### Setup

```bash
git clone https://github.com/Deep9873/UnifyPDF.git
cd UnifyPDF

npm install                 # also runs `prisma generate`
cp .env.example .env        # fill in your values
npx prisma migrate dev      # create the database tables

npm run dev                 # web app at http://localhost:3000
npm run worker:dev          # (optional) processing worker in another terminal
```

### Key environment variables

See [`.env.example`](.env.example) for the complete, commented list.

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random secret for signing tokens |
| `NEXT_PUBLIC_APP_URL` / `APP_URL` | Public URL of the web app |
| `NEXT_PUBLIC_API_BASE_URL` | URL of the processing API when it runs on a separate host |
| `FRONTEND_ORIGINS` / `COOKIE_DOMAIN` | CORS and cookie settings for split deployments |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google sign-in |

For small hosts (for example Oracle Free Tier) limit concurrency with `PROCESSING_MAX_CONCURRENCY=1`, `PROCESSING_MAX_QUEUE_SIZE=25` and `PROCESSING_QUEUE_TIMEOUT_MS=60000`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Generate Prisma client and build for production |
| `npm start` | Run the production build |
| `npm run worker:dev` / `worker:start` | Run the processing worker (watch / production) |
| `npm run lint` | Lint the codebase |

## Project structure

```text
UnifyPDF/
├── prisma/            # Schema and migrations (admin panel, support tickets, API calls)
├── src/
│   ├── app/
│   │   ├── tools/     # One folder per PDF tool
│   │   ├── admin/     # Admin panel pages
│   │   ├── api/       # Route handlers (auth, files, processing, admin, tickets)
│   │   └── ...        # Landing, pricing, blog, legal and SEO pages
│   ├── components/    # Landing, layout, tools, support and UI components
│   └── lib/           # Config, stores, utilities
├── worker/            # Background processing server
└── docs/              # Admin panel, deployment and setup guides
```

## Deployment

Recommended split setup:

- **Vercel:** Next.js frontend, auth, dashboard, admin and SEO pages
- **Oracle Cloud (or any VPS):** heavy processing APIs on a subdomain such as `api.example.com`

Share cookies across subdomains with `COOKIE_DOMAIN=.example.com`. Step-by-

## Author

**Deep Jangid** · [@Deep9873](https://github.com/Deep9873)
