import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Lock, Pencil, PenLine, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import BlogShell from "@/components/blog/BlogShell";
import SignInPrompt from "@/components/blog/SignInPrompt";
import { LIMITS, deletePost, fetchMyPosts, fetchProfile, formatDate, friendlyError, savePost, saveProfile, type PublicPost } from "@/lib/blog";

type Filter = "all" | "published" | "draft";

const MyProfile = () => {
  const { user, loading: authLoading } = useCurrentUser();
  const { toast } = useToast();
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [profile, mine] = await Promise.all([fetchProfile(user.id), fetchMyPosts(user.id)]);
      setName(profile.display_name ?? (user.email ?? "").split("@")[0] ?? "");
      setBio(profile.bio ?? "");
      setPosts(mine);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => ({ all: posts.length, published: posts.filter((p) => p.status === "published").length, draft: posts.filter((p) => p.status === "draft").length }), [posts]);
  const shown = posts.filter((post) => filter === "all" || post.status === filter);

  const submitProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    if (!name.trim()) {
      toast({ title: "Add a name", description: "This is the name shown on your posts.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await saveProfile(user.id, { displayName: name, bio });
      setPosts((current) => current.map((post) => ({ ...post, author_name: name.trim() })));
      toast({ title: "Profile saved", description: "Only you can see this page." });
    } catch (err) {
      toast({ title: "Could not save", description: friendlyError(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (post: PublicPost) => {
    if (!user) return;
    setBusyId(post.id);
    try {
      const saved = await savePost(user.id, { title: post.title, body: post.body, tags: post.tags, authorName: post.author_name, status: post.status === "published" ? "draft" : "published" }, post);
      setPosts((current) => current.map((p) => (p.id === saved.id ? saved : p)));
      toast({ title: saved.status === "published" ? "Post published" : "Moved back to drafts" });
    } catch (err) {
      toast({ title: "Could not change that", description: friendlyError(err), variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (post: PublicPost) => {
    if (!user) return;
    setBusyId(post.id);
    try {
      await deletePost(post.id, user.id);
      setPosts((current) => current.filter((p) => p.id !== post.id));
      toast({ title: "Post deleted" });
    } catch (err) {
      toast({ title: "Could not delete", description: friendlyError(err), variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <BlogShell title="My profile" description="Your private profile and posts.">
      {authLoading ? null : !user ? (
        <SignInPrompt heading="Your private profile" text="Sign in to see your posts and drafts. Only you can open this page." next="/me" />
      ) : (
        <div className="space-y-10">
          <div>
            <p className="terminal-label">My profile</p>
            <h1 className="mt-2 text-3xl font-bold md:text-4xl">Hello, {name || "maker"}</h1>
            <p className="mt-2 inline-flex items-center gap-2 rounded-md bg-primary/10 px-3 py-1.5 text-sm text-primary"><Lock className="h-4 w-4" aria-hidden="true" />Only you can see this page. Other people see just the name on your published posts.</p>
          </div>

          {error ? (
            <div className="rounded-lg glass p-6" role="alert"><p className="text-sm">{error}</p><Button className="mt-4" variant="outline" onClick={() => void load()}>Try again</Button></div>
          ) : (
            <>
              <section aria-labelledby="profile-heading" className="rounded-lg glass p-6">
                <h2 id="profile-heading" className="text-xl font-semibold">About you</h2>
                <p className="mt-1 text-sm text-muted-foreground">Signed in as {user.email ?? "your phone number"}</p>
                <form onSubmit={submitProfile} className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="profile-name">Name shown on your posts</Label>
                    <Input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={LIMITS.name[1]} autoComplete="nickname" disabled={loading} />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <div className="flex items-baseline justify-between"><Label htmlFor="profile-bio">A line about you (only you see it)</Label><span className="text-xs text-muted-foreground">{bio.length} / {LIMITS.bio[1]}</span></div>
                    <Textarea id="profile-bio" rows={3} value={bio} onChange={(event) => setBio(event.target.value.slice(0, LIMITS.bio[1]))} placeholder="What do you like to build?" disabled={loading} />
                  </div>
                  <div className="sm:col-span-2"><Button type="submit" disabled={saving || loading}>{saving ? "Saving..." : "Save profile"}</Button></div>
                </form>
              </section>

              <section aria-labelledby="posts-heading">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="posts-heading" className="text-xl font-semibold">My posts</h2>
                  <Button asChild className="gap-2"><Link to="/write"><PenLine className="h-4 w-4" aria-hidden="true" />New post</Link></Button>
                </div>
                <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)} className="mt-4">
                  <TabsList>
                    <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
                    <TabsTrigger value="published">Published ({counts.published})</TabsTrigger>
                    <TabsTrigger value="draft">Drafts ({counts.draft})</TabsTrigger>
                  </TabsList>

                  {(["all", "published", "draft"] as Filter[]).map((value) => (
                    <TabsContent key={value} value={value} className="mt-4">
                      <div aria-busy={loading}>
                        {loading ? (
                          <ul className="grid gap-3">{[0, 1].map((n) => <li key={n}><Skeleton className="h-24 w-full rounded-lg" /></li>)}</ul>
                        ) : shown.length === 0 ? (
                          <div className="rounded-lg glass p-8 text-center">
                            <p className="text-sm text-muted-foreground">{filter === "draft" ? "No drafts." : filter === "published" ? "Nothing published yet." : "You have not written anything yet."}</p>
                            <Button asChild className="mt-4"><Link to="/write">Write your first post</Link></Button>
                          </div>
                        ) : (
                          <ul className="grid gap-3">
                            {shown.map((post) => (
                              <li key={post.id} className="rounded-lg glass p-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h3 className="font-display text-lg font-semibold">{post.status === "published" ? <Link to={`/community/${post.id}`} className="hover:text-primary">{post.title}</Link> : post.title}</h3>
                                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                      <Badge variant={post.status === "published" ? "default" : "secondary"}>{post.status === "published" ? "Published" : "Private draft"}</Badge>
                                      <span>Updated {formatDate(post.updated_at)}</span>
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    <Button asChild size="sm" variant="outline" className="gap-1.5"><Link to={`/write/${post.id}`}><Pencil className="h-4 w-4" aria-hidden="true" />Edit<span className="sr-only"> {post.title}</span></Link></Button>
                                    <Button size="sm" variant="outline" className="gap-1.5" disabled={busyId === post.id} onClick={() => void togglePublish(post)}>
                                      {post.status === "published" ? <><EyeOff className="h-4 w-4" aria-hidden="true" />Make private</> : <><Eye className="h-4 w-4" aria-hidden="true" />Publish</>}<span className="sr-only"> {post.title}</span>
                                    </Button>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button size="sm" variant="ghost" className="gap-1.5 text-muted-foreground hover:text-destructive" disabled={busyId === post.id}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete<span className="sr-only"> {post.title}</span></Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Delete this post?</AlertDialogTitle>
                                          <AlertDialogDescription>"{post.title}" will be removed for good{post.status === "published" ? " and nobody will be able to read it" : ""}. This cannot be undone.</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Keep it</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => void remove(post)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              </section>
            </>
          )}
        </div>
      )}
    </BlogShell>
  );
};

export default MyProfile;
