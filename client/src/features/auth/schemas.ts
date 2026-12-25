import { z } from "zod";

const email = z.email("Enter a valid email address.");

const PASSWORD_RULES: [RegExp, string][] = [
  [/.{8,}/, "at least 8 characters"],
  [/[A-Z]/, "one uppercase letter"],
  [/[!@#$%&^*]/, "one special character (!@#$%&^*)"],
  [/\d/, "one number (0-9)"],
];

/** Mirrors the server's registration rules, listing every unmet one at once. */
const newPassword = z.string().superRefine((value, context) => {
  const unmet = PASSWORD_RULES.filter(([rule]) => !rule.test(value));
  if (unmet.length > 0) {
    context.addIssue({
      code: "custom",
      message: `Password must include ${unmet.map(([, label]) => label).join(", ")}.`,
    });
  }
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Email is required."),
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be 3-20 characters.")
    .max(20, "Username must be 3-20 characters."),
  email,
  password: newPassword,
});

export const emailSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type EmailInput = z.infer<typeof emailSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
