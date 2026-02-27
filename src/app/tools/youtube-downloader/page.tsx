import { MediaDownloaderTool } from "@/components/tools/media-downloader-tool";

export default function YoutubeDownloaderPage() {
  return (
    <MediaDownloaderTool
      title="YouTube Video Downloader"
      description="Download YouTube videos with full HD quality options and audio-only extraction."
      source="youtube"
    />
  );
}
