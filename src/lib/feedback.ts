import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const FEEDBACK_OWNER_ID = "a7117138-63ae-4347-8dc6-432f958761b8";
export const FEEDBACK_PAGE_SIZE = 25;

export const feedbackInputSchema = z.object({
  type: z.enum(["suggestion", "complaint"]),
  message: z.string().trim().min(5, "Please write at least 5 characters.").max(2000, "Please keep the message to 2000 characters or fewer."),
  name: z.string().trim().max(120, "Please keep the name to 120 characters or fewer.").optional().default(""),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email address.").max(254, "Please keep the email to 254 characters or fewer.")]).optional().default(""),
  website: z.string().max(200).optional().default(""),
});

export type FeedbackInput = z.infer<typeof feedbackInputSchema>;
export type FeedbackType = "suggestion" | "complaint";
export type FeedbackStatus = "new" | "done";
export type FeedbackTypeFilter = "all" | FeedbackType;
export type FeedbackStatusFilter = "all" | FeedbackStatus;

export interface FeedbackEntry {
  id: string;
  type: FeedbackType;
  message: string;
  name: string | null;
  email: string | null;
  status: FeedbackStatus;
  created_at: string;
}

export interface FeedbackCursor {
  createdAt: string;
  id: string;
}

interface FeedbackFilters {
  type: FeedbackTypeFilter;
  status: FeedbackStatusFilter;
}

/** Owner-only reads. The database policies, not this client code, decide who receives rows. */
export const fetchFeedbackPage = async (filters: FeedbackFilters, cursor: FeedbackCursor | null) => {
  let query = supabase
    .from("feedback")
    .select("id, type, message, name, email, status, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(FEEDBACK_PAGE_SIZE + 1);

  if (filters.type !== "all") query = query.eq("type", filters.type);
  if (filters.status !== "all") query = query.eq("status", filters.status);
  if (cursor) {
    query = query.or(`created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []).map((row) => ({
    ...row,
    type: row.type as FeedbackType,
    status: row.status as FeedbackStatus,
  }));
  const entries = rows.slice(0, FEEDBACK_PAGE_SIZE);
  const last = entries[entries.length - 1];

  return {
    entries,
    nextCursor: rows.length > FEEDBACK_PAGE_SIZE && last ? { createdAt: last.created_at, id: last.id } : null,
  };
};
