import { useState } from "react";
import { Link } from "react-router-dom";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { CheckCircle2, Loader2, Lock, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import FeedbackShell from "@/components/feedback/FeedbackShell";
import { supabase } from "@/integrations/supabase/client";
import { feedbackInputSchema, type FeedbackType } from "@/lib/feedback";

const Feedback = () => {
  const [type, setType] = useState<FeedbackType>("suggestion");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = feedbackInputSchema.safeParse({ type, message, name, email, website });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form and try again.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: invokeError } = await supabase.functions.invoke("submit-feedback", { body: parsed.data });
      if (invokeError) {
        let messageText = "Could not send your message. Please try again.";
        if (invokeError instanceof FunctionsHttpError) {
          const payload = await invokeError.context.json().catch(() => null) as { error?: string } | null;
          if (payload?.error) messageText = payload.error;
          else if (invokeError.context.status === 429) messageText = "Too many messages were sent from this connection. Please wait and try again.";
        } else if (typeof navigator !== "undefined" && !navigator.onLine) {
          messageText = "You are offline. Reconnect and try again; your typed message is still here.";
        }
        throw new Error(messageText);
      }

      setSubmitted(true);
      setMessage("");
      setName("");
      setEmail("");
      setWebsite("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FeedbackShell title="Suggestions & Complaints" description="Send a private suggestion or complaint to the Search All site owner.">
      <div className="mx-auto max-w-2xl">
        <p className="terminal-label">Private feedback</p>
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">Suggestions &amp; Complaints</h1>
        <p className="mt-3 text-muted-foreground">Tell the site owner what would improve Search All, or explain a problem you experienced.</p>

        {submitted ? (
          <section className="mt-8 rounded-lg glass p-8 text-center" role="status" aria-live="polite">
            <CheckCircle2 className="mx-auto h-10 w-10 text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-semibold">Thank you for your feedback.</h2>
            <p className="mt-2 text-muted-foreground">Your message was sent privately to the site owner.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => setSubmitted(false)}>Send another message</Button>
              <Button asChild variant="outline"><Link to="/">Back to Search All</Link></Button>
            </div>
          </section>
        ) : (
          <form onSubmit={submit} noValidate className="mt-8 rounded-lg glass p-5 sm:p-7">
            <p className="flex items-center gap-2 rounded-md bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
              <Lock className="h-4 w-4" aria-hidden="true" />Only the site owner can read this.
            </p>

            <fieldset className="mt-6">
              <legend className="text-sm font-medium">What would you like to send?</legend>
              <RadioGroup value={type} onValueChange={(value) => setType(value as FeedbackType)} className="mt-3 grid gap-3 sm:grid-cols-2">
                <Label htmlFor="feedback-suggestion" className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-border bg-background px-4 font-normal">
                  <RadioGroupItem id="feedback-suggestion" value="suggestion" />Suggestion
                </Label>
                <Label htmlFor="feedback-complaint" className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-border bg-background px-4 font-normal">
                  <RadioGroupItem id="feedback-complaint" value="complaint" />Complaint
                </Label>
              </RadioGroup>
            </fieldset>

            <div className="mt-6 space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <Label htmlFor="feedback-message">Message <span aria-hidden="true">*</span></Label>
                <span className="text-xs text-muted-foreground">{message.length} / 2000</span>
              </div>
              <Textarea id="feedback-message" value={message} onChange={(event) => setMessage(event.target.value)} rows={8} maxLength={2000} required aria-describedby="feedback-message-help" placeholder="Write at least 5 characters. Please include useful details." />
              <p id="feedback-message-help" className="text-xs text-muted-foreground">Required, 5–2000 characters.</p>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="feedback-name">Name (optional)</Label>
                <Input id="feedback-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} autoComplete="name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="feedback-email">Contact email (optional)</Label>
                <Input id="feedback-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} autoComplete="email" />
              </div>
            </div>

            <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
              <label htmlFor="feedback-website">Website</label>
              <input id="feedback-website" value={website} onChange={(event) => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" />
            </div>

            {error && <div className="mt-6 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">{error}</div>}

            <Button type="submit" className="mt-7 w-full gap-2 sm:w-auto" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
              {submitting ? "Sending…" : "Send privately"}
            </Button>
          </form>
        )}
      </div>
    </FeedbackShell>
  );
};

export default Feedback;
