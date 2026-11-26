import { useCallback, useEffect, useState } from "react";
import type { ProjectInstructions } from "@/types/arduino";

export interface CustomProject {
  id: string;
  name: string;
  description: string;
  device: string;
  components: string;
  createdAt: string;
  /** AI-generated build plan, cached so it opens offline too. */
  plan?: ProjectInstructions | null;
  /** Set when the idea was declined for safety reasons. */
  blocked?: { reason: string; saferAlternative?: string } | null;
  /** Idea photo kept locally so the plan can still be built after reconnecting. */
  image?: string | null;
  /** Up to 10 idea pictures, kept until the plan is built so a retry still has them. */
  images?: string[];
}

const STORAGE_KEY = "searchall.customProjects";

const read = (): CustomProject[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CustomProject[]) : [];
  } catch {
    return [];
  }
};

/** Single shared store so every mounted component stays in sync. */
let store: CustomProject[] = read();
const listeners = new Set<(next: CustomProject[]) => void>();

const commit = (next: CustomProject[]) => {
  store = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Pictures are big. If storage is full, keep the projects and drop only the pictures.
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(next.map((p) => ({ ...p, image: null, images: undefined })))
      );
    } catch {
      /* storage unavailable: the app still works for this visit */
    }
  }
  listeners.forEach((listener) => listener(next));
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      store = read();
      listeners.forEach((listener) => listener(store));
    }
  });
}

export const useCustomProjects = () => {
  const [projects, setProjects] = useState<CustomProject[]>(store);

  useEffect(() => {
    listeners.add(setProjects);
    setProjects(store);
    return () => {
      listeners.delete(setProjects);
    };
  }, []);

  const addProject = useCallback(
    (project: Omit<CustomProject, "id" | "createdAt">) => {
      const created: CustomProject = {
        ...project,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      commit([created, ...store]);
      return created;
    },
    []
  );

  const updateProject = useCallback((id: string, patch: Partial<CustomProject>) => {
    commit(store.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const removeProject = useCallback((id: string) => {
    commit(store.filter((p) => p.id !== id));
  }, []);

  return { projects, addProject, updateProject, removeProject };
};
