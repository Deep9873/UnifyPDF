import { create } from "zustand";
import { persist } from "zustand/middleware";

interface FileItem {
    id: string;
    file: File;
    name: string;
    size: number;
    progress: number;
    status: "idle" | "uploading" | "processing" | "done" | "error";
    preview?: string;
    result?: Blob;
    resultName?: string;
}

interface FileStore {
    files: FileItem[];
    activeIndex: number;
    addFiles: (files: File[]) => void;
    setFiles: (files: FileItem[]) => void;
    removeFile: (id: string) => void;
    updateFile: (id: string, updates: Partial<FileItem>) => void;
    clearFiles: () => void;
    reorderFiles: (from: number, to: number) => void;
    setActiveIndex: (index: number) => void;
}

export const useFileStore = create<FileStore>((set) => ({
    files: [],
    activeIndex: 0,
    addFiles: (newFiles) =>
        set((state) => {
            const updatedFiles = [
                ...state.files,
                ...newFiles.map((file) => ({
                    id: Math.random().toString(36).substring(2, 11),
                    file,
                    name: file.name,
                    size: file.size,
                    progress: 0,
                    status: "idle" as const,
                })),
            ];
            return {
                files: updatedFiles,
                activeIndex: updatedFiles.length - 1
            };
        }),
    setFiles: (files) => set({ files, activeIndex: 0 }),
    removeFile: (id) =>
        set((state) => {
            const newFiles = state.files.filter((f) => f.id !== id);
            return {
                files: newFiles,
                activeIndex: Math.min(state.activeIndex, Math.max(0, newFiles.length - 1))
            };
        }),
    updateFile: (id, updates) =>
        set((state) => ({
            files: state.files.map((f) => (f.id === id ? { ...f, ...updates } : f)),
        })),
    clearFiles: () => set({ files: [], activeIndex: 0 }),
    reorderFiles: (from, to) =>
        set((state) => {
            const files = [...state.files];
            const [moved] = files.splice(from, 1);
            files.splice(to, 0, moved);
            return { files };
        }),
    setActiveIndex: (activeIndex) => set({ activeIndex }),
}));

interface UserStore {
    user: null | {
        id: string;
        email: string;
        name: string;
        plan: "FREE" | "PRO";
        dailyUses: number;
        adminRole?: string;
    };
    setUser: (user: UserStore["user"]) => void;
    clearUser: () => void;
}

export const useUserStore = create<UserStore>()(
    persist(
        (set) => ({
            user: null,
            setUser: (user) => set({ user }),
            clearUser: () => set({ user: null }),
        }),
        {
            name: "unifypdf-user",
        }
    )
);
