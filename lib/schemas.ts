import { z } from "zod";

export const audienceValues = ["individual", "enterprise"] as const;
export const budgetValues = [
  "0-5k",
  "5-10k",
  "10k-25k",
  "25k-plus",
  "not-sure",
] as const;

export const contactSchema = z
  .object({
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
    company: z
      .string()
      .trim()
      .max(200, "Keep the company name under 200 characters.")
      .optional()
      .or(z.literal("")),
    address: z
      .string()
      .trim()
      .max(300, "Keep the address under 300 characters.")
      .optional()
      .or(z.literal("")),
    budget: z.enum(budgetValues, {
      message: "Pick a budget range.",
    }),
    message: z
      .string()
      .trim()
      .min(10, "A few sentences helps us scope a good answer.")
      .max(4000, "Please keep your message under 4,000 characters."),
  })
  .superRefine((data, ctx) => {
    if (data.audience === "enterprise" && !data.company) {
      ctx.addIssue({
        code: "custom",
        path: ["company"],
        message: "Please enter your company or team name.",
      });
    }
  });

export type ContactInput = z.infer<typeof contactSchema>;

export const budgetLabels: Record<(typeof budgetValues)[number], string> = {
  "0-5k": "$0 – $5,000",
  "5-10k": "$5,000 – $10,000",
  "10k-25k": "$10,000 – $25,000",
  "25k-plus": "$25,000+",
  "not-sure": "Not sure yet",
};
