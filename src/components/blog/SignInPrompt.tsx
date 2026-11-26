import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

/** Shown instead of a private page when nobody is signed in. After signing in, the person lands back where they were. */
const SignInPrompt = ({ heading, text, next }: { heading: string; text: string; next: string }) => (
  <div className="mx-auto max-w-md rounded-lg glass p-8 text-center">
    <h1 className="text-2xl font-bold">{heading}</h1>
    <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <Button asChild><Link to={`/auth?next=${encodeURIComponent(next)}`}>Sign in</Link></Button>
      <Button asChild variant="outline"><Link to={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></Button>
    </div>
  </div>
);

export default SignInPrompt;
