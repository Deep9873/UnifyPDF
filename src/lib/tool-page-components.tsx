import MergePDFPage from "@/app/tools/merge/page";
import SplitPDFPage from "@/app/tools/split/page";
import RemovePagesPage from "@/app/tools/remove-pages/page";
import ExtractPagesPage from "@/app/tools/extract-pages/page";
import OrganizePagesPage from "@/app/tools/organize/page";
import ScanToPdfPage from "@/app/tools/scan-to-pdf/page";
import CompressPDFPage from "@/app/tools/compress/page";
import RepairPdfPage from "@/app/tools/repair-pdf/page";
import OcrPdfPage from "@/app/tools/ocr/page";
import JpgToPdfPage from "@/app/tools/jpg-to-pdf/page";
import WordToPdfPage from "@/app/tools/word-to-pdf/page";
import PowerPointToPdfPage from "@/app/tools/ppt-to-pdf/page";
import ExcelToPdfPage from "@/app/tools/excel-to-pdf/page";
import HtmlToPdfPage from "@/app/tools/html-to-pdf/page";
import PdfToWordPage from "@/app/tools/pdf-to-word/page";
import PdfToPowerPointPage from "@/app/tools/pdf-to-powerpoint/page";
import PdfToExcelPage from "@/app/tools/pdf-to-excel/page";
import PdfToPdfaPage from "@/app/tools/pdf-to-pdfa/page";
import PdfToDxfPage from "@/app/tools/pdf-to-dxf/page";
import PdfToHpglPage from "@/app/tools/pdf-to-hpgl/page";
import PdfToGcodePage from "@/app/tools/pdf-to-gcode/page";
import YoutubeDownloaderPage from "@/app/tools/youtube-downloader/page";
import ShortsDownloaderPage from "@/app/tools/shorts-downloader/page";
import ReelsDownloaderPage from "@/app/tools/reels-downloader/page";
import InstagramPostDownloaderPage from "@/app/tools/instagram-post-downloader/page";
import PdfToJpgPage from "@/app/tools/pdf-to-jpg/page";
import RotatePdfPage from "@/app/tools/rotate/page";
import WatermarkPage from "@/app/tools/watermark/page";
import PageNumbersPage from "@/app/tools/page-numbers/page";
import ProtectPdfPage from "@/app/tools/protect/page";
import UnlockPdfPage from "@/app/tools/unlock/page";
import MetadataPage from "@/app/tools/metadata/page";
import EsignPdfPage from "@/app/tools/esign/page";
import ViewMetadataPage from "@/app/tools/view-metadata/page";
import CropPdfPage from "@/app/tools/crop/page";
import EditPdfPage from "@/app/tools/edit-pdf/page";
import RedactPdfPage from "@/app/tools/redact-pdf/page";
import ComparePdfPage from "@/app/tools/compare-pdf/page";

export const TOOL_PAGE_COMPONENTS = {
  merge: MergePDFPage,
  split: SplitPDFPage,
  "remove-pages": RemovePagesPage,
  "extract-pages": ExtractPagesPage,
  organize: OrganizePagesPage,
  "scan-to-pdf": ScanToPdfPage,
  compress: CompressPDFPage,
  "repair-pdf": RepairPdfPage,
  ocr: OcrPdfPage,
  "jpg-to-pdf": JpgToPdfPage,
  "word-to-pdf": WordToPdfPage,
  "ppt-to-pdf": PowerPointToPdfPage,
  "excel-to-pdf": ExcelToPdfPage,
  "html-to-pdf": HtmlToPdfPage,
  "pdf-to-word": PdfToWordPage,
  "pdf-to-powerpoint": PdfToPowerPointPage,
  "pdf-to-excel": PdfToExcelPage,
  "pdf-to-pdfa": PdfToPdfaPage,
  "pdf-to-dxf": PdfToDxfPage,
  "pdf-to-hpgl": PdfToHpglPage,
  "pdf-to-gcode": PdfToGcodePage,
  "youtube-downloader": YoutubeDownloaderPage,
  "shorts-downloader": ShortsDownloaderPage,
  "reels-downloader": ReelsDownloaderPage,
  "instagram-post-downloader": InstagramPostDownloaderPage,
  "pdf-to-jpg": PdfToJpgPage,
  rotate: RotatePdfPage,
  watermark: WatermarkPage,
  "page-numbers": PageNumbersPage,
  protect: ProtectPdfPage,
  unlock: UnlockPdfPage,
  metadata: MetadataPage,
  esign: EsignPdfPage,
  "view-metadata": ViewMetadataPage,
  crop: CropPdfPage,
  "edit-pdf": EditPdfPage,
  "redact-pdf": RedactPdfPage,
  "compare-pdf": ComparePdfPage,
} as const;

export type ToolPageComponentKey = keyof typeof TOOL_PAGE_COMPONENTS;
