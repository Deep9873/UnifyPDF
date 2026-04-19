"use client";

const DB_NAME = "unifypdf-edit-pdf";
const DB_VERSION = 1;
const STORE_NAME = "sources";

type StoredEditPdfSource = {
  id: string;
  file: Blob;
  name: string;
  size: number;
  createdAt: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Unable to open edit workspace storage."));
  });
}

export async function saveEditPdfSource(file: File) {
  const db = await openDb();
  const id = `edit-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const payload: StoredEditPdfSource = {
    id,
    file,
    name: file.name,
    size: file.size,
    createdAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(payload);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Unable to save edit workspace file."));
  });

  return payload;
}

export async function loadEditPdfSource(id: string): Promise<StoredEditPdfSource | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve((request.result as StoredEditPdfSource | undefined) || null);
    request.onerror = () => reject(request.error || new Error("Unable to load edit workspace file."));
  });
}

export async function deleteEditPdfSource(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Unable to delete edit workspace file."));
  });
}
