import { Users } from "lucide-react";
import { useOnlineVisitors } from "@/hooks/useOnlineVisitors";

/** Small pill for the top bar: how many people are using the site right now. */
const OnlineNow = () => {
  const count = useOnlineVisitors();
  if (count === null || count < 1) return null;
  return (
    <p
      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm text-foreground/90"
      title="People using Search All right now"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
      </span>
      <Users className="h-4 w-4" aria-hidden="true" />
      <span aria-live="polite">
        {count} online<span className="sr-only"> now</span>
      </span>
    </p>
  );
};

export default OnlineNow;
