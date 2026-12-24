import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email.")
  .refine(
    (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    "Enter a valid email address.",
  );

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signupSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer."),
});

export type AuthErrorLike = {
  status?: number;
  code?: string;
  message?: string;
};

export function getAuthErrorMessage(error: unknown, mode: "login" | "signup"): string {
  const e = (error ?? {}) as AuthErrorLike;
  const code = (e.code ?? "").toUpperCase();
  const message = (e.message ?? "").toLowerCase();

  if (
    e.status === 429 ||
    code.includes("RATE") ||
    message.includes("too many")
  ) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  if (
    code.includes("EXIST") ||
    message.includes("already exists") ||
    message.includes("user already")
  ) {
    return "An account with this email already exists. Try logging in.";
  }

  if (
    mode === "login" &&
    (e.status === 401 ||
      code.includes("INVALID") ||
      message.includes("invalid") ||
      message.includes("incorrect"))
  ) {
    return "Email or password is incorrect.";
  }

  if (mode === "signup" && (message.includes("password") || code.includes("PASSWORD"))) {
    return "Password must be between 8 and 128 characters.";
  }

  return "Something went wrong. Please try again.";
}

export function nameFromEmail(email: string): string {
  const local = email.trim().split("@")[0];
  return local ? local.slice(0, 80) : "CalmDo user";
}
