import { MediaDownloaderTool } from "@/components/tools/media-downloader-tool";

export default function ShortsDownloaderPage() {
  return (
    <MediaDownloaderTool
      title="YouTube Shorts Downloader"
      description="Download YouTube Shorts in available quality options including full HD where available, or extract audio only."
      source="youtube"
    />
  );
}
