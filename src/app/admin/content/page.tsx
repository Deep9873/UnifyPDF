"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";
import { PDF_TOOLS } from "@/lib/constants";
import { TOOL_SEO_ENTRIES } from "@/lib/seo/config";
import { BLOG_ENTRIES } from "@/lib/seo/blog";

type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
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
  ...TOOL_SEO_ENTRIES.map((entry) => `/${entry.slug}`),
  ...BLOG_ENTRIES.map((entry) => `/blog/${entry.slug}`),
  ...PDF_TOOLS.map((tool) => tool.href),
];

export default function AdminContentPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [pageSeoRows, setPageSeoRows] = useState<PageSeo[]>([]);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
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
  const [seoLoading, setSeoLoading] = useState(false);

  const normalizePath = (value: string) => {
    const x = value.trim();
    if (!x) return "/";
    const prefixed = x.startsWith("/") ? x : `/${x}`;
    return prefixed === "/" ? "/" : prefixed.replace(/\/+$/, "");
  };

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
    const normalizedSlug = slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

    if (!normalizedSlug || !title.trim()) {
      toast.error("Slug and title are required.");
      return;
    }
    if (content.trim().length < 50) {
      toast.error("Blog content should be at least 50 characters.");
      return;
    }

    const res = await fetch("/api/admin/content/settings", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        entity: "blogPost",
        slug: normalizedSlug,
        title,
        excerpt,
        content,
        published,
      }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to save post");
    toast.success("Post saved");
    setSlug("");
    setTitle("");
    setExcerpt("");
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

  const loadPost = (post: BlogPost) => {
    setSlug(post.slug);
    setTitle(post.title);
    setExcerpt(post.excerpt || "");
    setContent(post.content || "");
    setPublished(Boolean(post.published));
  };

  const fetchCurrentSeoFromPage = async (path: string, silent = false) => {
    const normalized = normalizePath(path);
    setSeoLoading(true);
    try {
      const res = await fetch(normalized, { cache: "no-store", credentials: "include" });
      const html = await res.text();
      if (!res.ok) {
        if (!silent) toast.error(`Unable to fetch page SEO for ${normalized}`);
        return;
      }

      const doc = new DOMParser().parseFromString(html, "text/html");
      const pageTitle = doc.querySelector("title")?.textContent?.trim() || "";
      const pageDescription =
        doc.querySelector('meta[name="description"]')?.getAttribute("content")?.trim() || "";
      const pageKeywords =
        doc.querySelector('meta[name="keywords"]')?.getAttribute("content")?.trim() || "";
      const canonicalRaw =
        doc.querySelector('link[rel="canonical"]')?.getAttribute("href")?.trim() || "";
      let canonicalPath = "";
      if (canonicalRaw) {
        try {
          canonicalPath = new URL(canonicalRaw, window.location.origin).pathname || canonicalRaw;
        } catch {
          canonicalPath = canonicalRaw;
        }
      }

      setSeoTitle(pageTitle);
      setSeoDescription(pageDescription);
      setSeoKeywords(pageKeywords);
      if (canonicalPath) setSeoCanonicalPath(canonicalPath);
      if (!silent) toast.success("Fetched current page metadata");
    } catch {
      if (!silent) toast.error("Failed to fetch current page metadata");
    } finally {
      setSeoLoading(false);
    }
  };

  const loadSeoRow = async (path: string) => {
    const normalized = normalizePath(path);
    setSeoPath(normalized);
    const row = pageSeoRows.find((item) => item.path === normalized);
    setSeoTitle(row?.title || "");
    setSeoDescription(row?.description || "");
    setSeoKeywords((row?.keywords || []).join(", "));
    setSeoCanonicalPath(row?.canonicalPath || "");
    setSeoNoindex(Boolean(row?.noindex));
    setSeoNofollow(Boolean(row?.nofollow));
    await fetchCurrentSeoFromPage(normalized, true);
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
    await fetchCurrentSeoFromPage(seoPath, true);
  };

  useEffect(() => {
    void fetchCurrentSeoFromPage(seoPath, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Short excerpt/description"
          className="h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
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
            onChange={(e) => {
              void loadSeoRow(e.target.value);
            }}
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
            onChange={(e) => setSeoPath(normalizePath(e.target.value))}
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
          <button
            onClick={() => {
              void fetchCurrentSeoFromPage(seoPath);
            }}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
          >
            {seoLoading ? "Fetching..." : "Auto Fetch Current SEO"}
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
                <button
                  onClick={() => loadPost(post)}
                  className="mt-2 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold dark:border-slate-700"
                >
                  Edit Post
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
