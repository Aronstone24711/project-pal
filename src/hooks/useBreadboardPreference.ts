import { useCallback, useEffect, useState } from "react";
import { useSkillLevel } from "@/hooks/useSkillLevel";

const KEY = "searchall.breadboardView";

/** Preference for the optional breadboard visual. On by default for beginners, off otherwise. */
export const useBreadboardPreference = () => {
  const { profile } = useSkillLevel();
  const defaultOn = profile?.breadboardByDefault ?? false;
  const [enabled, setEnabled] = useState(defaultOn);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(KEY);
      setEnabled(stored === null ? defaultOn : stored === "1");
    } catch {
      setEnabled(defaultOn);
    }
  }, [defaultOn]);

  const setPreference = useCallback((next: boolean) => {
    setEnabled(next);
    try {
      localStorage.setItem(KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, []);

  return { enabled, setPreference };
};
