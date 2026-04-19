"use client";

import { useMemo, useState } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { useFileStore } from "@/lib/store";
import { saveEditPdfSource } from "@/lib/client/edit-pdf-workspace";

export default function EditPdfPage() {
  const { files, activeIndex } = useFileStore();
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [launching, setLaunching] = useState(false);
  const file = files[activeIndex]?.file || null;

  const sourceLabel = useMemo(() => {
    if (!file) return "No PDF selected";
    return `${file.name} · ${Math.round(file.size / 1024)} KB`;
  }, [file]);

  const openWorkspace = async (sourceFile: File) => {
    setLaunching(true);
    setLaunchError(null);
    try {
      const stored = await saveEditPdfSource(sourceFile);
      const targetUrl = `/tools/edit-pdf/workspace?id=${encodeURIComponent(stored.id)}`;
      const opened = window.open(targetUrl, "_blank", "noopener,noreferrer");
      if (!opened) {
        window.location.href = targetUrl;
      }
    } catch (error) {
      setLaunchError(
        error instanceof Error ? error.message : "Unable to open the full editor workspace."
      );
    } finally {
      setLaunching(false);
    }
  };

  return (
    <ToolLayout
      title="Edit PDF"
      description="Open a dedicated full-screen editor to replace text, add text, place images, and sign pages with a more professional editing workspace."
      icon={FileText}
      color="text-indigo-600"
      bgColor="bg-indigo-50"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          <FileUploadZone
            multiple={false}
            maxFiles={1}
            label="Drop PDF here"
            description="The editor opens in a dedicated full-screen workspace"
            onFilesAdded={(acceptedFiles) => {
              const selected = acceptedFiles[0];
              if (selected) {
                void openWorkspace(selected);
              }
            }}
          />

          {launchError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {launchError}
            </div>
          ) : null}
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-400">Editor workspace</p>
          <h2 className="mt-3 text-2xl font-bold text-slate-900">Full-screen PDF editing</h2>
          <p className="mt-3 text-sm leading-7 text-slate-700">
            We open Edit PDF in a separate workspace so you get a large preview, more precise controls, and room for layered edits like text, images, and signatures.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Replace text</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Click visible text on the page and edit it live inside the preview.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Add overlays</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Insert free text, place images, and add signature elements on top of the page.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">Work on any screen</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Desktop gets a side panel. Mobile gets a bottom editing bar with focused controls.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Current selection</p>
            <p className="mt-2 text-sm font-semibold text-slate-900">{sourceLabel}</p>
            <button
              type="button"
              disabled={!file || launching}
              onClick={() => {
                if (file) {
                  void openWorkspace(file);
                }
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ExternalLink className="h-4 w-4" />
              {launching ? "Opening workspace..." : "Open editor in new tab"}
            </button>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
}
