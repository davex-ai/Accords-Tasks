import Link from "next/link";
import { redirect } from "next/navigation";
import SignupForm from "@/components/SignupForm";
import { getOAuthErrorMessage } from "@/lib/auth-validation";
import { isGoogleEnabled } from "@/server/auth";
import { getSessionUserId } from "@/server/session";
import styles from "@/styles/ui.module.css";

type Props = {
  searchParams: Promise<{ error?: string | string[] }>;
};

export default async function SignupPage({ searchParams }: Props) {
  const userId = await getSessionUserId();
  if (userId) redirect("/lists");

  const params = await searchParams;
  const errorCode = Array.isArray(params.error) ? params.error[0] : params.error;
  const initialError = getOAuthErrorMessage(errorCode, "signin");

  return (
    <>
      <h1 className={styles.authTitle}>Create your account</h1>
      <SignupForm googleEnabled={isGoogleEnabled()} initialError={initialError} />
      <p className={styles.authSwitch}>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </>
  );
}
