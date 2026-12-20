import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Limits. The database enforces the same numbers, so these only give friendly messages first. */
export const LIMITS = { title: [3, 120], body: [1, 20000], name: [1, 40], bio: [0, 300], tags: 5, tagLength: 24 } as const;
export const PAGE_SIZE = 12;

export type PostStatus = "draft" | "published";

/** What anyone can read. It never includes who owns the post. */
export interface PublicPost {
  id: string;
  author_name: string;
  title: string;
  body: string;
  tags: string[];
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

const PUBLIC_COLUMNS = "id, author_name, title, body, tags, status, published_at, created_at, updated_at";

export interface Profile {
  display_name: string | null;
  bio: string | null;
}

// Keep this feature's schema local until the generated database types include its migration.
// This narrow client type avoids cascading errors in the shared generated schema.
type BlogPostRow = {
  id: string;
  author_id: string;
  author_name: string;
  title: string;
  body: string;
  tags: string[];
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type BlogPostInsert = Pick<BlogPostRow, "author_id" | "author_name" | "title" | "body"> &
  Partial<Omit<BlogPostRow, "author_id" | "author_name" | "title" | "body">>;

type BlogPostUpdate = Partial<BlogPostRow>;

type BlogProfileRow = {
  id: string;
  user_id: string;
  display_name: string | null;
  preferred_language: string | null;
  save_history: boolean | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
};

type BlogProfileInsert = Pick<BlogProfileRow, "user_id"> & Partial<Omit<BlogProfileRow, "user_id">>;
type BlogProfileUpdate = Partial<BlogProfileRow>;

type BlogDatabase = {
  __InternalSupabase: { PostgrestVersion: "13.0.5" };
  public: {
    Tables: {
      blog_posts: {
        Row: BlogPostRow;
        Insert: BlogPostInsert;
        Update: BlogPostUpdate;
        Relationships: [];
      };
      profiles: {
        Row: BlogProfileRow;
        Insert: BlogProfileInsert;
        Update: BlogProfileUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

const blogSupabase = supabase as unknown as SupabaseClient<BlogDatabase>;

/** A friendly sentence for any failure, so screens never show raw database text. */
export const friendlyError = (error: unknown): string => {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "You are offline. The community needs the internet. Your lessons and saved projects still work.";
  const message = error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : "";
  if (/row-level security|permission denied|jwt|not authenticated/i.test(message)) return "You need to be signed in as the author to do that.";
  if (/check constraint|violates/i.test(message)) return "Something in your post is too short or too long. Please check the title, text and tags.";
  if (/fetch|network|failed to/i.test(message)) return "Could not reach the server. Check your connection and try again.";
  return "Something went wrong. Please try again.";
};

export const normalizeTag = (raw: string): string =>
  raw.toLowerCase().replace(/^#+/, "").replace(/[^a-z0-9+\- ]/g, "").trim().replace(/\s+/g, "-").slice(0, LIMITS.tagLength);

/** Turns "LED, ESP32, #beginner" into a clean, unique list of at most five tags. */
export const parseTags = (input: string): string[] => {
  const seen = new Set<string>();
  for (const part of input.split(/[,\n]/)) {
    const tag = normalizeTag(part);
    if (tag) seen.add(tag);
  }
  return Array.from(seen).slice(0, LIMITS.tags);
};

export const readingMinutes = (text: string): number => Math.max(1, Math.round(text.trim().split(/\s+/).filter(Boolean).length / 200));

export const excerpt = (text: string, max = 180): string => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
};

export const formatDate = (iso: string | null): string =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";

/** Escapes the characters that act as wildcards in a text search. */
const likeEscape = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

export interface FeedQuery {
  tag?: string;
  search?: string;
  /** Show posts older than this publish time. Used for "Load more". */
  before?: string | null;
}

export const fetchFeed = async ({ tag, search, before }: FeedQuery) => {
  let query = blogSupabase.from("blog_posts").select(PUBLIC_COLUMNS).eq("status", "published").order("published_at", { ascending: false }).limit(PAGE_SIZE + 1);
  if (tag) query = query.contains("tags", [tag]);
  const term = search?.trim();
  if (term) query = query.ilike("title", `%${likeEscape(term.slice(0, 80))}%`);
  if (before) query = query.lt("published_at", before);
  const { data, error } = await query;
  if (error) throw error;
  const rows = (data ?? []) as PublicPost[];
  return { posts: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
};

export const fetchPublicPost = async (id: string) => {
  const { data, error } = await blogSupabase.from("blog_posts").select(PUBLIC_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as PublicPost | null) ?? null;
};

/** True when the signed-in person wrote this post. Only the author can ever get a row back. */
export const isMyPost = async (id: string, userId: string): Promise<boolean> => {
  const { data } = await blogSupabase.from("blog_posts").select("id").eq("id", id).eq("author_id", userId).maybeSingle();
  return Boolean(data);
};

/** Everything the signed-in person wrote, drafts included. Nobody else can read these rows. */
export const fetchMyPosts = async (userId: string) => {
  const { data, error } = await blogSupabase.from("blog_posts").select(PUBLIC_COLUMNS).eq("author_id", userId).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as PublicPost[];
};

export const fetchMyPost = async (id: string, userId: string) => {
  const { data, error } = await blogSupabase.from("blog_posts").select(PUBLIC_COLUMNS).eq("id", id).eq("author_id", userId).maybeSingle();
  if (error) throw error;
  return (data as PublicPost | null) ?? null;
};

export interface PostInput {
  title: string;
  body: string;
  tags: string[];
  authorName: string;
  status: PostStatus;
}

/** Creates a post, or updates one when `id` is given. Publishing keeps the first publish date. */
export const savePost = async (userId: string, input: PostInput, existing?: PublicPost | null): Promise<PublicPost> => {
  const publishedAt = input.status === "published" ? existing?.published_at ?? new Date().toISOString() : null;
  const fields = { title: input.title.trim(), body: input.body.trim(), tags: input.tags, author_name: input.authorName.trim(), status: input.status, published_at: publishedAt };
  const request = existing
    ? blogSupabase.from("blog_posts").update(fields).eq("id", existing.id).eq("author_id", userId)
    : blogSupabase.from("blog_posts").insert({ ...fields, author_id: userId });
  const { data, error } = await request.select(PUBLIC_COLUMNS).single();
  if (error) throw error;
  return data as PublicPost;
};

export const deletePost = async (id: string, userId: string) => {
  const { error } = await blogSupabase.from("blog_posts").delete().eq("id", id).eq("author_id", userId);
  if (error) throw error;
};

/** The private profile. Row-level security means only its owner can ever read it. */
export const fetchProfile = async (userId: string): Promise<Profile> => {
  const { data, error } = await blogSupabase.from("profiles").select("display_name, bio").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return { display_name: data?.display_name ?? null, bio: data?.bio ?? null };
};

/** Saves the profile, and keeps the name on the person's own posts in step with it. */
export const saveProfile = async (userId: string, profile: { displayName: string; bio: string }) => {
  const values = { display_name: profile.displayName.trim(), bio: profile.bio.trim() || null };
  const updated = await blogSupabase.from("profiles").update(values).eq("user_id", userId).select("user_id");
  if (updated.error) throw updated.error;
  if (!updated.data || updated.data.length === 0) {
    const inserted = await blogSupabase.from("profiles").insert({ user_id: userId, ...values });
    if (inserted.error) throw inserted.error;
  }
  const renamed = await blogSupabase.from("blog_posts").update({ author_name: values.display_name }).eq("author_id", userId);
  if (renamed.error) throw renamed.error;
};
