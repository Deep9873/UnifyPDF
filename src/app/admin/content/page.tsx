"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";

type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  published: boolean;
  updatedAt: string;
};

export default function AdminContentPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementBody, setAnnouncementBody] = useState("");

  const fetchData = async () => {
    const res = await fetch("/api/admin/content/settings", { cache: "no-store", credentials: "include" });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to load content");
    setPosts(json.posts || []);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const savePost = async () => {
    const res = await fetch("/api/admin/content/settings", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        entity: "blogPost",
        slug,
        title,
        content,
        published,
      }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to save post");
    toast.success("Post saved");
    setSlug("");
    setTitle("");
    setContent("");
    setPublished(false);
    fetchData();
  };

  const createAnnouncement = async () => {
    const res = await fetch("/api/admin/content/settings", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        entity: "announcement",
        title: announcementTitle,
        body: announcementBody,
        type: "INFO",
        active: true,
      }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to create announcement");
    toast.success("Announcement created");
    setAnnouncementTitle("");
    setAnnouncementBody("");
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="text-sm font-semibold">Blog Post Editor</h3>
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="Slug"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Post content"
          className="h-40 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
          Publish immediately
        </label>
        <button
          onClick={savePost}
          className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
        >
          Save Post
        </button>
      </div>

      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <h3 className="text-sm font-semibold">Global Announcement</h3>
          <input
            value={announcementTitle}
            onChange={(e) => setAnnouncementTitle(e.target.value)}
            placeholder="Announcement title"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            value={announcementBody}
            onChange={(e) => setAnnouncementBody(e.target.value)}
            placeholder="Announcement body"
            className="h-24 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            onClick={createAnnouncement}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
          >
            Publish Announcement
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <h3 className="mb-2 text-sm font-semibold">Recent Blog Posts</h3>
          <ul className="space-y-2 text-sm">
            {posts.map((post) => (
              <li key={post.id} className="rounded-xl border border-slate-100 px-3 py-2 dark:border-slate-800">
                <p className="font-medium">{post.title}</p>
                <p className="text-xs text-slate-500">
                  /{post.slug} • {post.published ? "Published" : "Draft"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
