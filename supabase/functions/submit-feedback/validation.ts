import { z } from "npm:zod@3.25.76";

export const feedbackSubmissionSchema = z.object({
  type: z.enum(["suggestion", "complaint"]),
  message: z.string().trim().min(5).max(2000),
  name: z.string().trim().max(120).optional().default(""),
  email: z.union([z.literal(""), z.string().trim().email().max(254)]).optional().default(""),
  website: z.string().max(200).optional().default(""),
}).strict();
