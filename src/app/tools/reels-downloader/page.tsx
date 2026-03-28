import { MediaDownloaderTool } from "@/components/tools/media-downloader-tool";

export default function ReelsDownloaderPage() {
  return (
    <MediaDownloaderTool
      title="Instagram Reels Downloader"
      description="Download Instagram Reels in quality options and extract audio-only output in MP3 or M4A."
      source="instagram"
      placeholder="https://www.instagram.com/reel/..."
    />
  );
}
