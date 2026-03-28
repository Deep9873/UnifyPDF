# UnifyPDF Deployment on Oracle Free Tier (Ubuntu VM)

For the newer lightweight Oracle worker mode that avoids `npm run build` on Oracle, see `docs/ORACLE_WORKER_DEPLOY.md`.

This guide covers:
- secure GitHub upload
- what files must never be uploaded
- production deployment on Oracle Always Free

Split deployment recommended for this project:
- `www.your-domain.com` on Vercel for the main Next.js app
- `api.your-domain.com` on Oracle for heavy file-processing APIs
- shared auth cookie domain: `.your-domain.com`

Recommended architecture on Oracle Free Tier:
- VM runs `Next.js + PM2 + Nginx` as the processing backend
- Vercel serves the public frontend
- PostgreSQL runs on managed service or Oracle local PostgreSQL if you choose
- PDF tools run with strict low concurrency

## 1. Push Project to GitHub Securely

### 1.1 Create/update `.gitignore`

Ensure these are ignored before first push:

```gitignore
# runtime/build
node_modules/
.next/
out/
dist/
coverage/
*.log

# env/secrets
.env
.env.*
!.env.example

# local/dev artifacts
uploads/
tmp/
temp/
.cookies.txt
*.sqlite
*.db
prisma/dev.db

# keys/certs
*.pem
*.key
*.crt
id_rsa
id_ed25519

# OS/editor
.DS_Store
Thumbs.db
.vscode/
.idea/
```

### 1.2 Never upload these files

- `.env` and all real secrets
- cloud/API private keys
- DB dumps/backups
- logs containing user data
- local upload/temp folders (`uploads/`, `tmp/`)
- any credential JSON files

### 1.3 Push commands

```bash
git init
git remote add origin https://github.com/<your-username>/<repo>.git
git add .
git status
git commit -m "Initial production-ready UnifyPDF"
git branch -M main
git push -u origin main
```

If repo already exists, use:

```bash
git add .
git commit -m "Update deployment and dashboard footer/nav"
git push origin main
```

## 2. Create Oracle VM

1. Oracle Cloud -> `Compute` -> `Instances` -> Create.
2. Image: `Ubuntu 22.04`.
3. Shape: `VM.Standard.E2.1.Micro` (Always Free).
4. In VCN Security List / NSG, allow inbound:
- `22` (SSH)
- `80` (HTTP)
- `443` (HTTPS)

## 3. SSH + Install Dependencies

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential nginx certbot python3-certbot-nginx
sudo apt install -y libreoffice ghostscript poppler-utils pstoedit ffmpeg python3-pip
python3 -m pip install --upgrade --break-system-packages yt-dlp
```

Install Node.js 20:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

Install PM2:

```bash
sudo npm i -g pm2
```

## 4. Pull Code on Oracle

```bash
sudo mkdir -p /var/www/unifypdf
sudo chown -R $USER:$USER /var/www/unifypdf
cd /var/www/unifypdf
git clone https://github.com/<your-username>/<repo>.git .
npm ci
```

## 5. Configure Production Environment

Create `.env` on server only:

```bash
nano /var/www/unifypdf/.env
```

Example:

```env
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://www.your-domain.com
NEXT_PUBLIC_API_BASE_URL=https://api.your-domain.com
APP_URL=https://www.your-domain.com
FRONTEND_ORIGINS=https://www.your-domain.com
COOKIE_DOMAIN=.your-domain.com
COOKIE_SAME_SITE=lax
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?schema=public
DIRECT_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require
JWT_SECRET=replace_with_long_random_secret
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GHOSTSCRIPT_PATH=/usr/bin
LIBREOFFICE_PATH=/usr/bin/libreoffice
PSTOEDIT_PATH=/usr/bin/pstoedit
FFMPEG_PATH=/usr/bin/ffmpeg
YT_DLP_PATH=/usr/local/bin/yt-dlp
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
```

Generate strong JWT secret:

```bash
openssl rand -base64 48
```

### 5.1 Database recommendation (important)

Do not run heavy conversion stack and PostgreSQL together on a tiny VM unless traffic is very low.

Use managed PostgreSQL in production and set `DATABASE_URL` to that remote host.

### 5.2 Add swap (stability on low RAM)

```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

## 6. Prisma + Build + Start

```bash
cd /var/www/unifypdf
npx prisma generate
npx prisma migrate deploy
npm run build
pm2 start npm --name unifypdf -- start -- -p 3000
# keep single instance on low-RAM VM
pm2 scale unifypdf 1
pm2 save
pm2 startup
```

Health check:

```bash
curl -I http://127.0.0.1:3000
```

## 7. Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/unifypdf
```

Use:

```nginx
server {
  listen 80;
  server_name api.your-domain.com;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Enable and reload:

```bash
sudo ln -s /etc/nginx/sites-available/unifypdf /etc/nginx/sites-enabled/unifypdf
sudo nginx -t
sudo systemctl reload nginx
```

## 8. Enable SSL

Point `api.your-domain.com` A record to Oracle VM public IP, then:

```bash
sudo certbot --nginx -d api.your-domain.com
```

For Vercel:
- point `www.your-domain.com` to Vercel
- keep the main app deployed there
- add the same env values in Vercel dashboard

Important:
- use the same root domain on both sides
- `vercel.app` frontend + Oracle IP/domain backend is not enough for shared cookie auth

## 9. Update Flow (after new GitHub pushes)

```bash
cd /var/www/unifypdf
git pull origin main
npm ci
npx prisma migrate deploy
npm run build
pm2 restart unifypdf
```

## 10. Operations and Security Checklist

- Keep `.env` only on server, never in GitHub.
- Rotate JWT and OAuth secrets if exposed.
- Enforce HTTPS only.
- Keep Oracle firewall open only for required ports.
- Prefer managed PostgreSQL over local DB on micro VM.
- Keep PM2 app count to `1` process on low RAM.
- Monitor:

```bash
pm2 status
pm2 logs unifypdf --lines 200
sudo systemctl status nginx
```

- Oracle Free VM has limited RAM; keep queue concurrency conservative in `.env`:
  - `PROCESSING_MAX_CONCURRENCY`
  - `PROCESSING_PRO_CONCURRENCY`
  - `PROCESSING_FREE_CONCURRENCY`
  - `PROCESSING_MAX_QUEUE_SIZE`
  - `PDF_TOOL_TIMEOUT_*` values
