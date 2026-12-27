import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDocumentHead } from "@/hooks/useDocumentHead";

interface Props {
  title: string;
  description: string;
  children: ReactNode;
}

const FeedbackShell = ({ title, description, children }: Props) => {
  useDocumentHead(`${title} | Search All`, description);

  return (
    <div className="min-h-screen bg-background">
      <a href="#feedback-main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <header className="border-b border-border/60 bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Button asChild variant="ghost" className="gap-2">
            <Link to="/"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Search All</Link>
          </Button>
          <p className="text-sm font-medium text-muted-foreground">Private feedback</p>
        </div>
      </header>
      <main id="feedback-main" className="mx-auto max-w-5xl px-4 pb-24 pt-10">{children}</main>
      <footer className="border-t border-border/60 py-6 text-center text-sm text-muted-foreground">Created by Leeroy Bansal</footer>
    </div>
  );
};

export default FeedbackShell;
