import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Clock3, Link2, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import BlogShell from "@/components/blog/BlogShell";
import { excerpt, fetchPublicPost, formatDate, friendlyError, isMyPost, readingMinutes, type PublicPost } from "@/lib/blog";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CommunityPost = () => {
  const { id = "" } = useParams();
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [post, setPost] = useState<PublicPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPost(null);
    if (!UUID.test(id)) {
      setLoading(false);
      return;
    }
    fetchPublicPost(id)
      .then((result) => !cancelled && setPost(result))
      .catch((err) => !cancelled && setError(friendlyError(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    setMine(false);
    if (user && post) isMyPost(post.id, user.id).then((result) => !cancelled && setMine(result));
    return () => {
      cancelled = true;
    };
  }, [user, post]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: "Link copied", description: "Share it with anyone." });
    } catch {
      toast({ title: "Could not copy", description: "Copy the address from your browser instead.", variant: "destructive" });
    }
  };

  return (
    <BlogShell title={post?.title ?? "Post"} description={post ? excerpt(post.body, 150) : "A post from the Search All community."}>
      {loading ? (
        <div className="space-y-4" aria-busy="true"><Skeleton className="h-10 w-3/4" /><Skeleton className="h-5 w-1/3" /><Skeleton className="h-64 w-full" /></div>
      ) : error ? (
        <div className="rounded-lg glass p-6" role="alert"><p className="text-sm">{error}</p><Button asChild className="mt-4" variant="outline"><Link to="/community">Back to the community</Link></Button></div>
      ) : !post ? (
        <div className="rounded-lg glass p-8 text-center">
          <h1 className="text-2xl font-bold">We could not find that post</h1>
          <p className="mt-2 text-sm text-muted-foreground">It may have been removed, or it is still a private draft.</p>
          <Button asChild className="mt-4"><Link to="/community">Back to the community</Link></Button>
        </div>
      ) : (
        <article className="mx-auto max-w-2xl">
          <h1 className="text-3xl font-bold leading-tight md:text-4xl">{post.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>By {post.author_name}</span><span aria-hidden="true">·</span>
            <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time><span aria-hidden="true">·</span>
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /><span>{readingMinutes(post.body)} min read</span>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void copyLink()} className="gap-2"><Link2 className="h-4 w-4" aria-hidden="true" />Copy link</Button>
            {mine && <Button asChild size="sm" className="gap-2"><Link to={`/write/${post.id}`}><Pencil className="h-4 w-4" aria-hidden="true" />Edit your post</Link></Button>}
          </div>
          {/* Plain text only. Nothing a writer types is ever run as code. */}
          <div className="mt-8 whitespace-pre-wrap break-words text-base leading-8">{post.body}</div>
          {post.tags.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-2" aria-label="Tags">
              {post.tags.map((tag) => <li key={tag}><Link to={`/community?tag=${encodeURIComponent(tag)}`}><Badge variant="outline" className="hover:border-primary">#{tag}</Badge></Link></li>)}
            </ul>
          )}
          <div className="mt-12 border-t border-border/60 pt-6"><Button asChild variant="ghost"><Link to="/community">← More from the community</Link></Button></div>
        </article>
      )}
    </BlogShell>
  );
};

export default CommunityPost;
