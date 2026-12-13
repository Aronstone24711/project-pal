import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { countPresence } from "@/lib/presence";

/**
 * Live number of people with the site open right now (Supabase Realtime presence).
 * Nothing is stored and no personal data is sent: each tab joins with a random id.
 * Returns null while offline or until the first answer, so the header shows nothing instead of a wrong number.
 */
export const useOnlineVisitors = (): number | null => {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      const key = crypto.randomUUID();
      channel = supabase.channel("site-visitors", { config: { presence: { key } } });
      channel
        .on("presence", { event: "sync" }, () => setCount(countPresence(channel?.presenceState())))
        .subscribe((status) => {
          if (status === "SUBSCRIBED") void channel?.track({ at: Date.now() });
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setCount(null);
        });
    } catch {
      setCount(null);
    }
    return () => {
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  return count;
};
