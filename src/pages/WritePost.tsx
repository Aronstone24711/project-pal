import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Loader2, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import BlogShell from "@/components/blog/BlogShell";
import SignInPrompt from "@/components/blog/SignInPrompt";
import { LIMITS, fetchMyPost, fetchProfile, friendlyError, parseTags, saveProfile, savePost, type Profile, type PublicPost } from "@/lib/blog";

const DRAFT_KEY = "searchall.blogDraft";

interface Fields { title: string; body: string; tags: string; name: string }

const readLocalDraft = (): Partial<Fields> => {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}") as Partial<Fields>;
  } catch {
    return {};
  }
};

const WritePost = () => {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useCurrentUser();
  const [existing, setExisting] = useState<PublicPost | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fields, setFields] = useState<Fields>({ title: "", body: "", tags: "", name: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<null | "draft" | "published">(null);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  // Load the profile (for the name) and, when editing, the post. Only the author can load their own post.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const loaded = await fetchProfile(user.id);
        if (cancelled) return;
        setProfile(loaded);
        const fallbackName = loaded.display_name || (user.email ?? "").split("@")[0] || "";
        if (id) {
          const post = await fetchMyPost(id, user.id);
          if (cancelled) return;
          if (!post) {
            setError("We could not find that post in your account.");
          } else {
            setExisting(post);
            setFields({ title: post.title, body: post.body, tags: post.tags.join(", "), name: post.author_name });
          }
        } else {
          const draft = readLocalDraft();
          setFields({ title: draft.title ?? "", body: draft.body ?? "", tags: draft.tags ?? "", name: draft.name || fallbackName });
        }
      } catch (err) {
        if (!cancelled) setError(friendlyError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, id]);

  // Keep an unsent new post on this device, so a closed tab never loses it.
  useEffect(() => {
    if (editing || !touched) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(fields));
    } catch {
      /* storage blocked: nothing to save */
    }
  }, [fields, editing, touched]);

  const tags = useMemo(() => parseTags(fields.tags), [fields.tags]);
  const problems = useMemo(() => {
    const list: string[] = [];
    const t = fields.title.trim().length;
    if (t < LIMITS.title[0]) list.push("Add a title (at least 3 letters).");
    else if (t > LIMITS.title[1]) list.push(`Make the title shorter (up to ${LIMITS.title[1]} letters).`);
    if (fields.body.trim().length < LIMITS.body[0]) list.push("Write something in the post.");
    else if (fields.body.length > LIMITS.body[1]) list.push(`The post is too long (up to ${LIMITS.body[1].toLocaleString()} letters).`);
    if (!fields.name.trim()) list.push("Add the name to show on your posts.");
    return list;
  }, [fields]);

  const update = (key: keyof Fields) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setTouched(true);
    setFields((current) => ({ ...current, [key]: event.target.value }));
  };

  const submit = async (status: "draft" | "published") => {
    if (!user) return;
    setTouched(true);
    if (problems.length > 0) {
      setError(problems[0]);
      return;
    }
    setError(null);
    setSaving(status);
    try {
      const saved = await savePost(user.id, { title: fields.title, body: fields.body, tags, authorName: fields.name, status }, existing);
      if (!profile?.display_name) await saveProfile(user.id, { displayName: fields.name, bio: profile?.bio ?? "" });
      if (!editing) {
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          /* nothing to clear */
        }
      }
      toast({ title: status === "published" ? "Your post is live" : "Draft saved", description: status === "published" ? "Everyone can read it in the community." : "Only you can see it in your profile." });
      navigate(status === "published" ? `/community/${saved.id}` : "/me");
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setSaving(null);
    }
  };

  const body = fields.body.length;

  return (
    <BlogShell title={editing ? "Edit post" : "Write a post"} description="Share an idea, a build or a tip with the Search All community.">
      {authLoading ? null : !user ? (
        <SignInPrompt heading="Sign in to write" text="You need an account so your posts and drafts stay yours. Reading is open to everyone." next={editing ? `/write/${id}` : "/write"} />
      ) : loading ? (
        <p className="text-sm text-muted-foreground" role="status">Loading...</p>
      ) : editing && !existing ? (
        <div className="rounded-lg glass p-6" role="alert"><p className="text-sm">{error ?? "We could not find that post."}</p><Button asChild className="mt-4" variant="outline"><Link to="/me">Go to my profile</Link></Button></div>
      ) : (
        <form onSubmit={(event) => { event.preventDefault(); void submit("published"); }} className="mx-auto max-w-2xl" noValidate>
          <p className="terminal-label">{editing ? "Editing" : "New post"}</p>
          <h1 className="mt-2 text-3xl font-bold">{editing ? "Edit your post" : "Share an idea"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Write in plain text. Save a private draft any time, and publish when you are ready.</p>

          <div className="mt-8 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="post-title">Title</Label>
              <Input id="post-title" value={fields.title} onChange={update("title")} maxLength={LIMITS.title[1]} placeholder="How I made a plant monitor" autoComplete="off" />
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between"><Label htmlFor="post-body">Your post</Label><span className={body > LIMITS.body[1] ? "text-xs text-destructive" : "text-xs text-muted-foreground"} aria-live="polite">{body.toLocaleString()} / {LIMITS.body[1].toLocaleString()}</span></div>
              <Textarea id="post-body" value={fields.body} onChange={update("body")} rows={14} placeholder="What did you build or learn? What went wrong? What would you tell a beginner?" />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="post-tags">Tags (up to 5, separated by commas)</Label>
                <Input id="post-tags" value={fields.tags} onChange={update("tags")} placeholder="esp32, beginner, sensors" aria-describedby="tag-preview" />
                <p id="tag-preview" className="text-xs text-muted-foreground">{tags.length > 0 ? `Will show as: ${tags.map((t) => `#${t}`).join(" ")}` : "Tags help people find your post."}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="post-name">Name shown on your posts</Label>
                <Input id="post-name" value={fields.name} onChange={update("name")} maxLength={LIMITS.name[1]} autoComplete="nickname" aria-describedby="name-help" />
                <p id="name-help" className="text-xs text-muted-foreground">Your email and profile stay private.</p>
              </div>
            </div>
          </div>

          {error && <p role="alert" className="mt-6 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

          <div className="mt-8 flex flex-wrap gap-3">
            <Button type="submit" disabled={saving !== null} className="gap-2">
              {saving === "published" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
              {existing?.status === "published" ? "Update post" : "Publish"}
            </Button>
            {(!existing || existing.status === "draft") && (
              <Button type="button" variant="outline" disabled={saving !== null} onClick={() => void submit("draft")} className="gap-2">
                {saving === "draft" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}Save private draft
              </Button>
            )}
            <Button asChild type="button" variant="ghost"><Link to={editing ? "/me" : "/community"}>Cancel</Link></Button>
          </div>
        </form>
      )}
    </BlogShell>
  );
};

export default WritePost;
