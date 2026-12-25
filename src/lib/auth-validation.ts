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

  if (code.includes("PROVIDER_NOT_CONFIGURED")) {
    return "Google sign-in is not available right now. Use your email and password.";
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

export type OAuthErrorContext = "signin" | "link";

export function getOAuthErrorMessage(
  code: string | null | undefined,
  context: OAuthErrorContext,
): string | null {
  if (!code) return null;
  const normalized = code.toLowerCase();

  if (normalized === "access_denied" || normalized === "cancelled") {
    return context === "link"
      ? "Google connection was cancelled. You can try again."
      : "Google sign-in was cancelled. You can try again, or use your email and password.";
  }

  if (normalized === "account_not_linked") {
    return "This email already has a CalmDo password account. Log in with your email and password, then choose Connect Google.";
  }

  if (normalized === "email_does_not_match") {
    return "That Google account uses a different email. Use the Google account with the same email as your CalmDo account.";
  }

  if (normalized === "account_already_linked_to_different_user") {
    return "That Google account is already connected to another CalmDo account.";
  }

  return context === "link"
    ? "Google could not be connected. Please try again."
    : "Google sign-in did not work. Please try again.";
}

export function nameFromEmail(email: string): string {
  const local = email.trim().split("@")[0];
  return local ? local.slice(0, 80) : "CalmDo user";
}
