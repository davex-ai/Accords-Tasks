"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  getAuthErrorMessage,
  nameFromEmail,
  signupSchema,
} from "@/lib/auth-validation";
import { issuesToFieldErrors } from "@/lib/validation";
import GoogleButton from "@/components/GoogleButton";
import styles from "@/styles/ui.module.css";

type Props = {
  googleEnabled: boolean;
  initialError?: string | null;
};

export default function SignupForm({ googleEnabled, initialError = null }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(initialError);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setFormError(null);
    const parsed = signupSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(issuesToFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    setPending(true);

    try {
      const normalizedEmail = parsed.data.email.toLowerCase();
      const { error } = await authClient.signUp.email({
        email: normalizedEmail,
        password: parsed.data.password,
        name: nameFromEmail(normalizedEmail),
      });
      if (error) {
        setFormError(getAuthErrorMessage(error, "signup"));
        return;
      }
      router.replace("/lists");
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.stack}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {formError && (
          <p role="alert" className={styles.error}>
            {formError}
          </p>
        )}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="signup-email">
            Email
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            className={styles.input}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
            required
          />
          {fieldErrors.email && (
            <p id="signup-email-error" className={styles.fieldError}>
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="signup-password">
            Password
          </label>
          <input
            id="signup-password"
            name="password"
            type="password"
            className={styles.input}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "signup-password-error" : "signup-password-hint"
            }
            required
          />
          <p id="signup-password-hint" className={styles.muted}>
            At least 8 characters.
          </p>
          {fieldErrors.password && (
            <p id="signup-password-error" className={styles.fieldError}>
              {fieldErrors.password}
            </p>
          )}
        </div>

        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>

      {googleEnabled && (
        <>
          <p className={styles.authDivider}>or</p>
          <GoogleButton mode="signin" errorCallbackURL="/signup" />
        </>
      )}
    </div>
  );
}
