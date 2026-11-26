-- Community blog: anyone can read published posts, only the author can see or change their own posts and profile.

-- A short bio for the private profile page. The profiles table is already readable only by its owner.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_bio_length;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_bio_length CHECK (bio IS NULL OR char_length(bio) <= 300);

CREATE TABLE IF NOT EXISTS public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- The name shown on the post. Copied from the profile so the private profile never has to be read by other people.
  author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 1 AND 40),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 120),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 20000),
  tags text[] NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 5),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT blog_posts_published_has_date CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS blog_posts_public_idx ON public.blog_posts (published_at DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS blog_posts_author_idx ON public.blog_posts (author_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS blog_posts_tags_idx ON public.blog_posts USING gin (tags);

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read published posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authors can read their own posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authors can create their own posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authors can update their own posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authors can delete their own posts" ON public.blog_posts;

CREATE POLICY "Anyone can read published posts" ON public.blog_posts
  FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "Authors can read their own posts" ON public.blog_posts
  FOR SELECT TO authenticated USING (auth.uid() = author_id);
CREATE POLICY "Authors can create their own posts" ON public.blog_posts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Authors can update their own posts" ON public.blog_posts
  FOR UPDATE TO authenticated USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Authors can delete their own posts" ON public.blog_posts
  FOR DELETE TO authenticated USING (auth.uid() = author_id);

-- Visitors who are not signed in cannot read who owns a post, only what it says.
REVOKE ALL ON public.blog_posts FROM anon;
GRANT SELECT (id, author_name, title, body, tags, status, published_at, created_at, updated_at) ON public.blog_posts TO anon;

DROP TRIGGER IF EXISTS blog_posts_set_updated_at ON public.blog_posts;
CREATE TRIGGER blog_posts_set_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
