import { assert, assertEquals } from "jsr:@std/assert@1";
import { feedbackSubmissionSchema } from "./validation.ts";

Deno.test("accepts a private suggestion without contact details", () => {
  const parsed = feedbackSubmissionSchema.safeParse({ type: "suggestion", message: "A useful suggestion" });
  assert(parsed.success);
  assertEquals(parsed.data.name, "");
});

Deno.test("rejects short, long and unknown submissions", () => {
  assertEquals(feedbackSubmissionSchema.safeParse({ type: "suggestion", message: "four" }).success, false);
  assertEquals(feedbackSubmissionSchema.safeParse({ type: "suggestion", message: "x".repeat(2001) }).success, false);
  assertEquals(feedbackSubmissionSchema.safeParse({ type: "other", message: "A valid message" }).success, false);
});
