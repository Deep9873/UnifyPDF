# Oracle Worker Deployment

This project can now run Oracle as a lightweight processing worker instead of building the full Next.js app.

Use this when:
- frontend/app/admin/dashboard are deployed on Vercel
- Oracle should handle only heavy processing routes
- you want to avoid `npm run build` on Oracle

## What the worker serves

The worker exposes:

- `/healthz`
- `/api/process`
- `/api/files/upload`
- `/api/tools/compress`
- `/api/tools/media-download`
- `/api/convert/word-to-pdf`
- `/api/convert/ppt-to-pdf`
- `/api/convert/pdf-to-word`
- `/api/convert/pdf-to-powerpoint`
- `/api/convert/pdf-to-excel`
- `/api/convert/pdf-to-pdfa`
- `/api/convert/pdf-to-dxf`
- `/api/convert/pdf-to-gcode`
- `/api/convert/pdf-to-hpgl`

These routes reuse the existing route handlers directly, but Oracle no longer needs a full Next production build.

## Oracle setup

SSH into Oracle:

```bash
ssh ubuntu@YOUR_ORACLE_PUBLIC_IP
```

Install dependencies:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential nginx certbot python3-certbot-nginx
sudo apt install -y libreoffice ghostscript poppler-utils pstoedit ffmpeg python3-pip
python3 -m pip install --upgrade --break-system-packages yt-dlp instaloader
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm i -g pm2
```

Clone/update repo:

```bash
sudo mkdir -p /var/www/unifypdf
sudo chown -R $USER:$USER /var/www/unifypdf
cd /var/www/unifypdf
git clone https://github.com/Deep9873/UnifyPDF.git .
git checkout master
npm ci
```

## Worker environment

Create `/var/www/unifypdf/.env`:

```env
NODE_ENV=production

NEXT_PUBLIC_APP_URL=https://www.unifypdf.click
APP_URL=https://www.unifypdf.click
NEXT_PUBLIC_API_BASE_URL=https://api.unifypdf.click
FRONTEND_ORIGINS=https://www.unifypdf.click,https://unifypdf.click

DATABASE_URL=YOUR_NEON_POOLED_URL
DIRECT_URL=YOUR_NEON_DIRECT_URL

COOKIE_DOMAIN=.unifypdf.click
COOKIE_SAME_SITE=lax

JWT_SECRET=THE_SAME_JWT_SECRET_AS_VERCEL
JWT_EXPIRES_IN=7d

GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET=YOUR_GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI=https://www.unifypdf.click/api/auth/google/callback
ADSENSE_PUBLISHER_ID=ca-pub-3708796769447102

LIBREOFFICE_PATH=/usr/bin/libreoffice
GHOSTSCRIPT_PATH=/usr/bin
PSTOEDIT_PATH=/usr/bin/pstoedit
FFMPEG_PATH=/usr/bin/ffmpeg
YT_DLP_PATH=/usr/local/bin/yt-dlp
WORKER_PORT=3000

CLOUDMERSIVE_ENABLED=false
CLOUDMERSIVE_API_KEYS=
CLOUDMERSIVE_TIMEOUT_MS=120000

ADOBE_PDF_SERVICES_ENABLED=false
ADOBE_PDF_SERVICES_CLIENT_ID=
ADOBE_PDF_SERVICES_CLIENT_SECRET=
ADOBE_PDF_SERVICES_CLIENT_ID_2=
ADOBE_PDF_SERVICES_CLIENT_SECRET_2=
ADOBE_PDF_SERVICES_TIMEOUT_MS=120000

PROCESSING_MAX_CONCURRENCY=1
PROCESSING_PRO_CONCURRENCY=1
PROCESSING_FREE_CONCURRENCY=1
PROCESSING_QUEUE_TIMEOUT_MS=60000
PROCESSING_MAX_QUEUE_SIZE=25

PDF_TOOL_TIMEOUT_LIBREOFFICE_MS=180000
PDF_TOOL_TIMEOUT_COMPRESS_MS=180000
PDF_TOOL_TIMEOUT_CAD_MS=180000
PDF_TOOL_TIMEOUT_PDFA_MS=120000
PDF_TOOL_TIMEOUT_MEDIA_MS=300000
WORKER_REQUEST_TIMEOUT_MS=900000
WORKER_KEEP_ALIVE_TIMEOUT_MS=65000
```

Important:
- use the same `JWT_SECRET` as Vercel
- `NEXT_PUBLIC_API_BASE_URL` on Vercel must point to this Oracle worker
- when `package.json` changes, always run `npm ci` on Oracle before restarting PM2
- when provider env vars change, restart PM2 so the worker picks up the new credentials

## Start worker

No Next build is required on Oracle for this worker mode.

Run:

```bash
cd /var/www/unifypdf
npx prisma generate
npx prisma migrate deploy
pm2 start npm --name unifypdf-worker -- run worker:start
pm2 save
pm2 startup
```

Verify:

```bash
pm2 status
curl -I http://127.0.0.1:3000/healthz
```

## Nginx

Create `/etc/nginx/sites-available/unifypdf-worker`:

```nginx
server {
  listen 80;
  server_name api.unifypdf.click;

  client_max_body_size 600M;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Enable:

```bash
sudo ln -s /etc/nginx/sites-available/unifypdf-worker /etc/nginx/sites-enabled/unifypdf-worker
sudo nginx -t
sudo systemctl reload nginx
```

Then SSL:

```bash
sudo certbot --nginx -d api.unifypdf.click
```

## Updating Oracle worker after new GitHub pushes

```bash
cd /var/www/unifypdf
git fetch origin
git checkout master
git pull origin master
npm ci
npx prisma migrate deploy
pm2 restart unifypdf-worker
```

## Health and logs

```bash
pm2 logs unifypdf-worker --lines 200
curl -I http://127.0.0.1:3000/healthz
curl -I https://api.unifypdf.click/healthz
```
