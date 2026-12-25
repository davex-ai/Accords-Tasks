"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage, loginSchema } from "@/lib/auth-validation";
import { issuesToFieldErrors } from "@/lib/validation";
import GoogleButton from "@/components/GoogleButton";
import styles from "@/styles/ui.module.css";

type Props = {
  googleEnabled: boolean;
  initialError?: string | null;
};

export default function LoginForm({ googleEnabled, initialError = null }: Props) {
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
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(issuesToFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    setPending(true);

    try {
      const { error } = await authClient.signIn.email({
        email: parsed.data.email.toLowerCase(),
        password: parsed.data.password,
        rememberMe: true,
      });
      if (error) {
        setFormError(getAuthErrorMessage(error, "login"));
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
          <label className={styles.label} htmlFor="login-email">
            Email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            className={styles.input}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            required
          />
          {fieldErrors.email && (
            <p id="login-email-error" className={styles.fieldError}>
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="login-password">
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            className={styles.input}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
            required
          />
          {fieldErrors.password && (
            <p id="login-password-error" className={styles.fieldError}>
              {fieldErrors.password}
            </p>
          )}
        </div>

        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>

      {googleEnabled && (
        <>
          <p className={styles.authDivider}>or</p>
          <GoogleButton mode="signin" errorCallbackURL="/login" />
        </>
      )}
    </div>
  );
}
