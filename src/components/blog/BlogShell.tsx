import type { ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowLeft, Lock, PenLine, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import AssistantChat from "@/components/AssistantChat";
import { useDocumentHead } from "@/hooks/useDocumentHead";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  description: string;
  children: ReactNode;
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn("inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted/50", isActive ? "bg-primary/10 text-primary" : "text-muted-foreground");

/** Shared frame for every community page: same look as the rest of the app, with one clear way back home. */
const BlogShell = ({ title, description, children }: Props) => {
  const { user } = useCurrentUser();
  const { pathname } = useLocation();
  useDocumentHead(`${title} | Search All`, description);

  return (
    <div className="min-h-screen skin-social">
      <a href="#blog-main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <header className="border-b border-border/60 bg-background/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Button asChild variant="ghost" className="gap-2">
            <Link to="/"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Search All</Link>
          </Button>
          <nav aria-label="Community" className="flex flex-wrap items-center gap-1">
            <NavLink to="/community" end className={linkClass}><Users className="h-4 w-4" aria-hidden="true" />Community</NavLink>
            <NavLink to="/write" className={linkClass}><PenLine className="h-4 w-4" aria-hidden="true" />Write</NavLink>
            {user ? (
              <NavLink to="/me" className={linkClass}><Lock className="h-4 w-4" aria-hidden="true" />My profile</NavLink>
            ) : (
              <NavLink to={`/auth?next=${encodeURIComponent(pathname)}`} className={linkClass}>Sign in</NavLink>
            )}
          </nav>
        </div>
      </header>
      <main id="blog-main" className="mx-auto max-w-5xl px-4 pb-24 pt-10">{children}</main>
      <AssistantChat language="en" englishLevel="easy" context="The user is reading or writing community posts." />
    </div>
  );
};

export default BlogShell;
