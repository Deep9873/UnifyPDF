# UnifyPDF

> All-in-one PDF toolkit for modern teams. Merge, split, compress, convert, and edit PDFs with ease.

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38bdf8?style=flat-square&logo=tailwindcss)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## 🚀 Features

### PDF Tools (17+)
- **Merge PDF** — Combine multiple PDFs into one
- **Split PDF** — Extract pages or split into multiple files
- **Compress PDF** — Reduce file size with quality control
- **PDF to Word** — Convert PDF to editable Word format
- **PDF to JPG** — Convert pages to high-quality images
- **JPG to PDF** — Convert images to PDF documents
- **Word to PDF** — Convert text documents to PDF
- **PowerPoint to PDF** — Convert presentations
- **Excel to PDF** — Convert spreadsheets
- **Rotate PDF** — Rotate pages to any angle
- **Watermark** — Add text watermarks with opacity control
- **Page Numbers** — Add customizable page numbers
- **Protect PDF** — Encrypt with password
- **Unlock PDF** — Remove password protection
- **Organize Pages** — Reorder, delete, rearrange pages
- **Edit Metadata** — Edit title, author, keywords
- **eSign PDF** — Draw, type, or upload signatures

### Platform Features
- 🌓 Dark/Light theme toggle
- 📱 Fully responsive (mobile-first)
- 🔐 JWT authentication (Google OAuth ready)
- 💳 Stripe subscription integration (placeholder)
- 📊 Usage tracking dashboard
- 🗑️ Auto-delete files after 30 minutes
- ⚡ Rate limiting
- 🔍 SEO optimized

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript |
| Styling | Tailwind CSS, Framer Motion |
| Icons | Lucide React |
| State | Zustand |
| PDF Processing | pdf-lib, pdfjs-dist |
| Database | PostgreSQL (Prisma ORM) |
| Auth | JWT + Google OAuth |
| Deployment | Vercel-compatible |

## 📦 Setup

### Prerequisites
- Node.js 18+
- PostgreSQL (optional, for full features)

### Installation

```bash
# Clone & install
cd unifypdf
npm install

# Setup environment
cp .env.example .env
# Edit .env with your values

# Generate Prisma client (if using DB)
npx prisma generate

# Run development server
npm run dev
```

### Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret key for JWT tokens |
| `NEXT_PUBLIC_APP_URL` | Your app URL |
| `STRIPE_SECRET_KEY` | Stripe API key (optional) |

For low-RAM production hosts (Oracle Free Tier), also set:

| Variable | Recommended |
|----------|-------------|
| `PROCESSING_MAX_CONCURRENCY` | `1` |
| `PROCESSING_PRO_CONCURRENCY` | `1` |
| `PROCESSING_FREE_CONCURRENCY` | `1` |
| `PROCESSING_MAX_QUEUE_SIZE` | `25` |
| `PROCESSING_QUEUE_TIMEOUT_MS` | `60000` |

## 🏗️ Project Structure

```
unifypdf/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── app/
│   │   ├── api/               # API routes
│   │   │   ├── auth/          # Auth endpoints
│   │   │   ├── files/         # File upload
│   │   │   └── process/       # Processing endpoint
│   │   ├── auth/              # Auth pages
│   │   ├── dashboard/         # User dashboard
│   │   ├── tools/             # All tool pages
│   │   │   ├── merge/
│   │   │   ├── split/
│   │   │   ├── compress/
│   │   │   └── ...
│   │   ├── pricing/
│   │   ├── about/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── landing/           # Landing page sections
│   │   ├── layout/            # Navbar, Footer
│   │   ├── providers/         # Theme provider
│   │   ├── tools/             # Tool components
│   │   └── ui/                # Reusable UI
│   └── lib/
│       ├── constants.ts       # App config
│       ├── store.ts           # Zustand stores
│       └── utils.ts           # Utilities
├── .env.example
├── tailwind.config.ts
└── package.json
```

## 🚀 Deployment (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Or connect repo on vercel.com
```

## Split Deployment: Vercel + Oracle

Recommended for this project:

- Vercel: Next.js frontend, auth pages, dashboard, admin, SEO pages
- Oracle: heavy processing APIs under a separate API subdomain

Use a shared root domain, for example:

- `www.unifypdf.com` -> Vercel
- `api.unifypdf.com` -> Oracle

Required environment variables:

- `NEXT_PUBLIC_APP_URL=https://www.unifypdf.com`
- `NEXT_PUBLIC_API_BASE_URL=https://api.unifypdf.com`
- `APP_URL=https://www.unifypdf.com`
- `FRONTEND_ORIGINS=https://www.unifypdf.com`
- `COOKIE_DOMAIN=.unifypdf.com`

This setup allows login cookies to be shared across subdomains while large file uploads go directly to Oracle.

## 📄 License

MIT License — use freely for personal or commercial projects.

## Admin Panel

Enterprise admin panel documentation is available at:

- `docs/ADMIN_PANEL.md`
