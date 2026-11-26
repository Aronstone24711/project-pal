import { useSyncExternalStore } from "react";
import { isSkillLevel, skillProfiles, type SkillLevel, type SkillProfile } from "@/data/skillLevels";

const KEY = "searchall.skillLevel";
const listeners = new Set<() => void>();
// undefined means "not read yet". It also keeps the choice for this visit if storage is blocked.
let current: SkillLevel | null | undefined;

const read = (): SkillLevel | null => {
  try {
    const stored = localStorage.getItem(KEY);
    return isSkillLevel(stored) ? stored : null;
  } catch {
    return null;
  }
};

const getSnapshot = (): SkillLevel | null => {
  if (current === undefined) current = read();
  return current;
};

const subscribe = (callback: () => void) => {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
};

export const setSkillLevel = (next: SkillLevel | null) => {
  current = next;
  try {
    if (next) localStorage.setItem(KEY, next);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the choice still lasts for this visit */
  }
  listeners.forEach((listener) => listener());
};

/** The builder's chosen experience level, shared by every screen and remembered on this device. */
export const useSkillLevel = (): { level: SkillLevel | null; profile: SkillProfile | null; setLevel: (next: SkillLevel | null) => void } => {
  const level = useSyncExternalStore(subscribe, getSnapshot, () => null);
  return { level, profile: level ? skillProfiles[level] : null, setLevel: setSkillLevel };
};
