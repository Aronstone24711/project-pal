CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('suggestion', 'complaint')),
  message text NOT NULL CHECK (
    char_length(message) BETWEEN 5 AND 2000
    AND message = btrim(message)
    AND char_length(btrim(message)) >= 5
  ),
  name text CHECK (
    name IS NULL OR (
      char_length(name) BETWEEN 1 AND 120
      AND name = btrim(name)
    )
  ),
  email text CHECK (
    email IS NULL OR (
      char_length(email) BETWEEN 3 AND 254
      AND email = btrim(email)
      AND position('@' IN email) > 1
    )
  ),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'done')),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

REVOKE ALL ON TABLE public.feedback FROM anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.feedback TO authenticated;
GRANT UPDATE (status) ON TABLE public.feedback TO authenticated;
GRANT ALL ON TABLE public.feedback TO service_role;

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only the owner can read feedback"
ON public.feedback FOR SELECT
TO authenticated
USING ((select auth.uid()) = 'a7117138-63ae-4347-8dc6-432f958761b8'::uuid);

CREATE POLICY "Only the owner can update feedback status"
ON public.feedback FOR UPDATE
TO authenticated
USING ((select auth.uid()) = 'a7117138-63ae-4347-8dc6-432f958761b8'::uuid)
WITH CHECK ((select auth.uid()) = 'a7117138-63ae-4347-8dc6-432f958761b8'::uuid);

CREATE POLICY "Only the owner can delete feedback"
ON public.feedback FOR DELETE
TO authenticated
USING ((select auth.uid()) = 'a7117138-63ae-4347-8dc6-432f958761b8'::uuid);

CREATE INDEX feedback_created_at_id_idx ON public.feedback (created_at DESC, id DESC);
CREATE INDEX feedback_status_created_at_idx ON public.feedback (status, created_at DESC);
CREATE INDEX feedback_type_created_at_idx ON public.feedback (type, created_at DESC);