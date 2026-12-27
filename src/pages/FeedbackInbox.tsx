import { useSearchParams } from "react-router-dom";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import FeedbackShell from "@/components/feedback/FeedbackShell";
import NotFound from "@/pages/NotFound";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { FEEDBACK_OWNER_ID, fetchFeedbackPage, type FeedbackStatusFilter, type FeedbackTypeFilter } from "@/lib/feedback";

const isTypeFilter = (value: string | null): value is FeedbackTypeFilter => value === "suggestion" || value === "complaint";
const isStatusFilter = (value: string | null): value is FeedbackStatusFilter => value === "new" || value === "done";

const FeedbackInbox = () => {
  const { user, loading: authLoading } = useCurrentUser();
  const isOwner = user?.id === FEEDBACK_OWNER_ID;
  const [params, setParams] = useSearchParams();
  const type = isTypeFilter(params.get("type")) ? params.get("type") as FeedbackTypeFilter : "all";
  const status = isStatusFilter(params.get("status")) ? params.get("status") as FeedbackStatusFilter : "all";
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const feedbackQuery = useInfiniteQuery({
    queryKey: ["feedback-inbox", type, status],
    queryFn: ({ pageParam }) => fetchFeedbackPage({ type, status }, pageParam),
    initialPageParam: null as { createdAt: string; id: string } | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: isOwner,
  });

  const markDone = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("feedback").update({ status: "done" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["feedback-inbox"] });
      toast({ title: "Marked as done" });
    },
    onError: () => toast({ title: "Could not update that message", description: "Please try again.", variant: "destructive" }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("feedback").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["feedback-inbox"] });
      toast({ title: "Message deleted" });
    },
    onError: () => toast({ title: "Could not delete that message", description: "Please try again.", variant: "destructive" }),
  });

  if (authLoading) {
    return <main className="flex min-h-screen items-center justify-center bg-background"><Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Checking sign-in" /></main>;
  }
  if (!isOwner) return <NotFound />;

  const setFilter = (key: "type" | "status", value: string) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value === "all") next.delete(key);
      else next.set(key, value);
      return next;
    });
  };

  const entries = feedbackQuery.data?.pages.flatMap((page) => page.entries) ?? [];

  return (
    <FeedbackShell title="Feedback inbox" description="The private Suggestions and Complaints inbox for the Search All site owner.">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <p className="terminal-label">Owner only</p>
          <h1 className="mt-2 text-3xl font-bold md:text-4xl">Feedback inbox</h1>
          <p className="mt-2 text-sm text-muted-foreground">Newest messages first. Submissions are never shown publicly.</p>
        </div>
        <Badge variant="secondary">Signed in as owner</Badge>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="feedback-type-filter" className="text-sm font-medium">Type</label>
          <Select value={type} onValueChange={(value) => setFilter("type", value)}>
            <SelectTrigger id="feedback-type-filter" aria-label="Filter by type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="suggestion">Suggestions</SelectItem>
              <SelectItem value="complaint">Complaints</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <label htmlFor="feedback-status-filter" className="text-sm font-medium">Status</label>
          <Select value={status} onValueChange={(value) => setFilter("status", value)}>
            <SelectTrigger id="feedback-status-filter" aria-label="Filter by status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="done">Done</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-6" aria-live="polite" aria-busy={feedbackQuery.isLoading}>
        {feedbackQuery.isLoading ? (
          <ul className="grid gap-4" aria-label="Loading feedback">{[0, 1, 2].map((item) => <li key={item}><Skeleton className="h-48 w-full rounded-lg" /></li>)}</ul>
        ) : feedbackQuery.error ? (
          <div className="rounded-lg glass p-6" role="alert">
            <p className="text-sm">Could not load the feedback inbox. Please try again.</p>
            <Button className="mt-4" variant="outline" onClick={() => void feedbackQuery.refetch()}>Try again</Button>
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-lg glass p-8 text-center">
            <h2 className="text-lg font-semibold">No messages found</h2>
            <p className="mt-2 text-sm text-muted-foreground">{type !== "all" || status !== "all" ? "No submissions match these filters." : "New suggestions and complaints will appear here."}</p>
          </div>
        ) : (
          <>
            <ul className="grid gap-4">
              {entries.map((entry) => (
                <li key={entry.id} className="rounded-lg glass p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={entry.type === "complaint" ? "destructive" : "default"}>{entry.type === "complaint" ? "Complaint" : "Suggestion"}</Badge>
                      <Badge variant={entry.status === "done" ? "secondary" : "outline"}>{entry.status === "done" ? "Done" : "New"}</Badge>
                    </div>
                    <time dateTime={entry.created_at} className="text-xs text-muted-foreground">{new Date(entry.created_at).toLocaleString()}</time>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6">{entry.message}</p>
                  <div className="mt-4 text-sm text-muted-foreground">
                    <p>From: <span className="text-foreground">{entry.name || "Anonymous"}</span></p>
                    {entry.email && <p className="mt-1 break-all">Contact: <a className="text-primary underline" href={`mailto:${entry.email}`}>{entry.email}</a></p>}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-border/60 pt-4">
                    {entry.status === "new" && (
                      <Button size="sm" variant="outline" className="gap-1.5" disabled={markDone.isPending} onClick={() => markDone.mutate(entry.id)}>
                        {markDone.isPending && markDone.variables === entry.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}Mark done
                      </Button>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="gap-1.5 text-muted-foreground hover:text-destructive" disabled={remove.isPending}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this feedback?</AlertDialogTitle>
                          <AlertDialogDescription>This permanently removes the message. This cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => remove.mutate(entry.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </li>
              ))}
            </ul>
            {feedbackQuery.hasNextPage && (
              <div className="mt-6 text-center">
                <Button variant="outline" disabled={feedbackQuery.isFetchingNextPage} onClick={() => void feedbackQuery.fetchNextPage()}>
                  {feedbackQuery.isFetchingNextPage && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}Load older messages
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </FeedbackShell>
  );
};

export default FeedbackInbox;
