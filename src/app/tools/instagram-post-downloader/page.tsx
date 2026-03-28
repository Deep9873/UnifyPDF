import { MediaDownloaderTool } from "@/components/tools/media-downloader-tool";

export default function InstagramPostDownloaderPage() {
  return (
    <MediaDownloaderTool
      title="Instagram Post Downloader"
      description="Download Instagram image posts in their original format, video posts as video, and carousel posts as a ZIP package."
      source="instagram"
      placeholder="https://www.instagram.com/p/..."
      mode="instagram_post"
    />
  );
}
