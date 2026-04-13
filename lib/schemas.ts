import { z } from "zod";

export const audienceValues = ["individual", "enterprise"] as const;
export const budgetValues = [
  "under-10k",
  "10k-25k",
  "25k-50k",
  "50k-plus",
  "not-sure",
] as const;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(120, "That's a long name — please shorten."),
  email: z
    .string()
    .trim()
    .email("That doesn't look like a valid email."),
  phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .or(z.literal("")),
  audience: z.enum(audienceValues, {
    message: "Choose individual or enterprise.",
  }),
  budget: z.enum(budgetValues, {
    message: "Pick a budget range.",
  }),
  message: z
    .string()
    .trim()
    .min(10, "A few sentences helps us scope a good answer.")
    .max(4000, "Please keep your message under 4,000 characters."),
});

export type ContactInput = z.infer<typeof contactSchema>;

export const budgetLabels: Record<(typeof budgetValues)[number], string> = {
  "under-10k": "Under $10,000",
  "10k-25k": "$10,000 – $25,000",
  "25k-50k": "$25,000 – $50,000",
  "50k-plus": "$50,000+",
  "not-sure": "Not sure yet",
};
