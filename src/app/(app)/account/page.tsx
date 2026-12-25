import { redirect } from "next/navigation";
import GoogleButton from "@/components/GoogleButton";
import { getOAuthErrorMessage } from "@/lib/auth-validation";
import { listLinkedProviderIds } from "@/server/accounts";
import { isGoogleEnabled } from "@/server/auth";
import { getSessionUserId } from "@/server/session";
import styles from "@/styles/ui.module.css";

type Props = {
  searchParams: Promise<{ error?: string | string[] }>;
};

export default async function AccountPage({ searchParams }: Props) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const params = await searchParams;
  const errorCode = Array.isArray(params.error) ? params.error[0] : params.error;
  const errorMessage = getOAuthErrorMessage(errorCode, "link");

  const linkedProviders = await listLinkedProviderIds();
  const googleLinked = linkedProviders.includes("google");
  const googleEnabled = isGoogleEnabled();

  return (
    <section className={styles.stack}>
      <div className={styles.stackSmall}>
        <h1 className={styles.pageTitle}>Account</h1>
        <p className={styles.muted}>Choose how you sign in to CalmDo.</p>
      </div>

      {errorMessage && (
        <p role="alert" className={styles.error}>
          {errorMessage}
        </p>
      )}

      <div className={styles.card}>
        <div className={styles.stackSmall}>
          <h2 className={styles.sectionTitle}>Sign-in methods</h2>
          <p className={styles.muted}>Email and password: connected</p>
          <p className={styles.muted}>
            Google: {googleLinked ? "connected" : "not connected"}
          </p>

          {googleLinked ? (
            <p>Google is connected. You can sign in with either method.</p>
          ) : googleEnabled ? (
            <div className={styles.stackSmall}>
              <p>
                Connect Google to sign in with one tap next time. Use the Google
                account with the same email as your CalmDo account.
              </p>
              <GoogleButton mode="link" errorCallbackURL="/account" />
            </div>
          ) : (
            <p>Google sign-in is not set up on this server yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
