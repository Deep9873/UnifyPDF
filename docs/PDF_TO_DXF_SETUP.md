# PDF to DXF Setup (Ghostscript + pstoedit)

This project includes `POST /api/convert/pdf-to-dxf` in:

- `src/app/api/convert/pdf-to-dxf/route.ts`

## API Input

Send `multipart/form-data`:

- `file` (required): PDF file
- `unit` (optional): `pt | in | mm | cm | m` (default `mm`)
- `scale` (optional): positive number (default `1`)

## API Behavior

- Validates PDF extension and size
- Validates PDF signature (`%PDF-`)
- Preflights PDF with Ghostscript (`nullpage`)
- Converts with pstoedit (`-f dxf`)
- Checks output exists and is non-empty
- Detects raster/scanned PDFs (no DXF vector entities) and returns `422`
- Deletes temp files/directories after processing

## Windows Setup

1. Install Ghostscript
   - Download and install from official Ghostscript releases.
2. Install pstoedit
   - Download/install pstoedit for Windows.
3. Set environment variables (recommended):

```powershell
setx GHOSTSCRIPT_PATH "C:\Program Files\gs\gs10.06.0\bin\gswin64c.exe"
setx PSTOEDIT_PATH "C:\Program Files\pstoedit\pstoedit.exe"
```

4. Restart terminal/editor after `setx`.
5. Verify:

```powershell
& "$env:GHOSTSCRIPT_PATH" -version
& "$env:PSTOEDIT_PATH" -help
```

## Linux Setup

Install packages:

```bash
sudo apt-get update
sudo apt-get install -y ghostscript pstoedit
```

Optional env variables:

```bash
export GHOSTSCRIPT_PATH=/usr/bin/gs
export PSTOEDIT_PATH=/usr/bin/pstoedit
```

Verify:

```bash
$GHOSTSCRIPT_PATH -version
$PSTOEDIT_PATH -help
```

## Notes

- Windows paths with spaces are supported because the API uses `spawn(command, args)` with `shell: false`.
- For scanned/image-only PDFs, conversion may fail by design with:
  - `"This PDF appears raster/scanned (no vector paths found). PDF to DXF requires vector content."`
