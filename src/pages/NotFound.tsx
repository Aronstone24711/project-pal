import { Link } from "react-router-dom";
import { useDocumentHead } from "@/hooks/useDocumentHead";

const NotFound = () => {
  useDocumentHead("Page not found | Search All", "That page does not exist. Go back to Search All and keep building.");

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">Page not found</h1>
        <p className="mb-6 text-lg text-muted-foreground">This page does not exist, or it moved.</p>
        <Link to="/" className="inline-flex min-h-11 items-center text-primary underline hover:text-primary/90">
          Back to Search All
        </Link>
      </div>
    </main>
  );
};

export default NotFound;
