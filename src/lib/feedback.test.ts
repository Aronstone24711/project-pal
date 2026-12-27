import { describe, expect, it } from "vitest";
import { feedbackInputSchema } from "./feedback";

const validInput = {
  type: "suggestion",
  message: "Please add more sensor lessons.",
  name: "",
  email: "",
  website: "",
};

describe("feedback input", () => {
  it("accepts a suggestion without optional contact details", () => {
    expect(feedbackInputSchema.safeParse(validInput).success).toBe(true);
  });

  it("rejects messages outside the 5 to 2000 character limits", () => {
    expect(feedbackInputSchema.safeParse({ ...validInput, message: "four" }).success).toBe(false);
    expect(feedbackInputSchema.safeParse({ ...validInput, message: "x".repeat(2001) }).success).toBe(false);
  });

  it("rejects an unknown type or invalid contact email", () => {
    expect(feedbackInputSchema.safeParse({ ...validInput, type: "other" }).success).toBe(false);
    expect(feedbackInputSchema.safeParse({ ...validInput, email: "not-an-email" }).success).toBe(false);
  });
});
