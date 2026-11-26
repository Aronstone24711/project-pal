import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, PenLine, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import BlogShell from "@/components/blog/BlogShell";
import PostCard from "@/components/blog/PostCard";
import { fetchFeed, friendlyError, normalizeTag, type PublicPost } from "@/lib/blog";

const Community = () => {
  const [params, setParams] = useSearchParams();
  const tag = normalizeTag(params.get("tag") ?? "");
  const q = (params.get("q") ?? "").slice(0, 80);
  const [search, setSearch] = useState(q);
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchFeed({ tag: tag || undefined, search: q });
      setPosts(result.posts);
      setHasMore(result.hasMore);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [tag, q]);

  useEffect(() => {
    setSearch(q);
    void load();
  }, [load, q]);

  const loadMore = async () => {
    const last = posts[posts.length - 1];
    if (!last?.published_at) return;
    setLoadingMore(true);
    try {
      const result = await fetchFeed({ tag: tag || undefined, search: q, before: last.published_at });
      setPosts((current) => [...current, ...result.posts]);
      setHasMore(result.hasMore);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoadingMore(false);
    }
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const next = new URLSearchParams(params);
    if (search.trim()) next.set("q", search.trim());
    else next.delete("q");
    setParams(next);
  };

  const clearFilters = () => {
    setSearch("");
    setParams({});
  };

  return (
    <BlogShell title="Community blog" description="Ideas, builds and tips shared by Search All makers.">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <p className="terminal-label">Community</p>
          <h1 className="mt-2 text-3xl font-bold md:text-4xl">Ideas from fellow makers</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">Read what others built and learned. Share your own. Your profile stays private to you.</p>
        </div>
        <Button asChild className="gap-2"><Link to="/write"><PenLine className="h-4 w-4" aria-hidden="true" />Write a post</Link></Button>
      </div>

      <form onSubmit={submitSearch} role="search" className="mt-6 flex flex-wrap gap-2">
        <label htmlFor="blog-search" className="sr-only">Search post titles</label>
        <Input id="blog-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles" maxLength={80} className="max-w-sm" />
        <Button type="submit" variant="secondary" className="gap-2"><Search className="h-4 w-4" aria-hidden="true" />Search</Button>
        {(tag || q) && <Button type="button" variant="ghost" onClick={clearFilters} className="gap-2"><X className="h-4 w-4" aria-hidden="true" />Clear filters</Button>}
      </form>
      {tag && <p className="mt-3 text-sm text-muted-foreground" role="status">Showing posts tagged <strong className="text-foreground">#{tag}</strong></p>}

      <div className="mt-6" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <ul className="grid gap-4" aria-label="Loading posts">{[0, 1, 2].map((n) => <li key={n}><Skeleton className="h-36 w-full rounded-lg" /></li>)}</ul>
        ) : error ? (
          <div className="rounded-lg glass p-6" role="alert">
            <p className="text-sm">{error}</p>
            <Button className="mt-4" variant="outline" onClick={() => void load()}>Try again</Button>
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-lg glass p-8 text-center">
            <h2 className="text-lg font-semibold">{tag || q ? "No posts match that" : "No posts yet"}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{tag || q ? "Try a different word or clear the filters." : "Be the first to share an idea."}</p>
            <Button asChild className="mt-4"><Link to="/write">Write the first post</Link></Button>
          </div>
        ) : (
          <>
            <ul className="grid gap-4">{posts.map((post) => <PostCard key={post.id} post={post} />)}</ul>
            {hasMore && (
              <div className="mt-6 text-center">
                <Button variant="outline" onClick={() => void loadMore()} disabled={loadingMore} className="gap-2">
                  {loadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}Load more
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </BlogShell>
  );
};

export default Community;
