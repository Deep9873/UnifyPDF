"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";
import { PDF_TOOLS } from "@/lib/constants";

type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  published: boolean;
  updatedAt: string;
};

type PageSeo = {
  key: string;
  path: string;
  title: string;
  description: string;
  keywords: string[];
  noindex: boolean;
  nofollow: boolean;
  canonicalPath: string;
  updatedAt: string;
};

const SEO_PRESET_PATHS = [
  "/",
  "/tools",
  "/pricing",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/cookie-policy",
  "/blog",
  "/careers",
  "/status",
  "/help-center",
  "/sitemap",
  "/best-alternative-to-ilovepdf",
  "/smallpdf-vs-unifypdf",
  "/adobe-acrobat-vs-unifypdf",
  "/how-to-merge-pdf-online-free",
  "/compress-pdf-without-losing-quality",
  "/for-students",
  "/for-businesses",
  "/for-hr-teams",
  "/for-legal-professionals",
  ...PDF_TOOLS.map((tool) => tool.href),
];

export default function AdminContentPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [pageSeoRows, setPageSeoRows] = useState<PageSeo[]>([]);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementBody, setAnnouncementBody] = useState("");
  const [seoPath, setSeoPath] = useState("/");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [seoCanonicalPath, setSeoCanonicalPath] = useState("");
  const [seoNoindex, setSeoNoindex] = useState(false);
  const [seoNofollow, setSeoNofollow] = useState(false);

  const fetchData = async () => {
    const res = await fetch("/api/admin/content/settings", { cache: "no-store", credentials: "include" });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to load content");
    setPosts(json.posts || []);
    const nextSeo = (json.pageSeo || []) as PageSeo[];
    setPageSeoRows(nextSeo);
    const current = nextSeo.find((item) => item.path === seoPath);
    if (current) {
      setSeoTitle(current.title || "");
      setSeoDescription(current.description || "");
      setSeoKeywords((current.keywords || []).join(", "));
      setSeoCanonicalPath(current.canonicalPath || "");
      setSeoNoindex(Boolean(current.noindex));
      setSeoNofollow(Boolean(current.nofollow));
    }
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

  const loadSeoRow = (path: string) => {
    setSeoPath(path);
    const row = pageSeoRows.find((item) => item.path === path);
    setSeoTitle(row?.title || "");
    setSeoDescription(row?.description || "");
    setSeoKeywords((row?.keywords || []).join(", "));
    setSeoCanonicalPath(row?.canonicalPath || "");
    setSeoNoindex(Boolean(row?.noindex));
    setSeoNofollow(Boolean(row?.nofollow));
  };

  const savePageSeo = async () => {
    const res = await fetch("/api/admin/content/settings", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        entity: "pageSeo",
        path: seoPath,
        title: seoTitle,
        description: seoDescription,
        keywords: seoKeywords,
        canonicalPath: seoCanonicalPath,
        noindex: seoNoindex,
        nofollow: seoNofollow,
      }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to save page SEO");
    toast.success("Page SEO saved");
    await fetchData();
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

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <h3 className="text-sm font-semibold">Page SEO Manager</h3>
          <select
            value={seoPath}
            onChange={(e) => loadSeoRow(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {Array.from(new Set(SEO_PRESET_PATHS)).map((path) => (
              <option key={path} value={path}>
                {path}
              </option>
            ))}
          </select>
          <input
            value={seoPath}
            onChange={(e) => setSeoPath(e.target.value)}
            placeholder="/custom-page-path"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            placeholder="Meta title"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            placeholder="Meta description"
            className="h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            value={seoKeywords}
            onChange={(e) => setSeoKeywords(e.target.value)}
            placeholder="Keywords (comma separated)"
            className="h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            value={seoCanonicalPath}
            onChange={(e) => setSeoCanonicalPath(e.target.value)}
            placeholder="Canonical path override (optional)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={seoNoindex}
                onChange={(e) => setSeoNoindex(e.target.checked)}
              />
              noindex
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={seoNofollow}
                onChange={(e) => setSeoNofollow(e.target.checked)}
              />
              nofollow
            </label>
          </div>
          <button
            onClick={savePageSeo}
            className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
          >
            Save Page SEO
          </button>
          {pageSeoRows.length > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {pageSeoRows.length} page SEO overrides configured.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <h3 className="mb-2 text-sm font-semibold">Recent Blog Posts</h3>
          <ul className="space-y-2 text-sm">
            {posts.map((post) => (
              <li key={post.id} className="rounded-xl border border-slate-100 px-3 py-2 dark:border-slate-800">
                <p className="font-medium">{post.title}</p>
                <p className="text-xs text-slate-500">
                  /{post.slug} - {post.published ? "Published" : "Draft"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
