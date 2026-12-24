import Link from "next/link";
import { redirect } from "next/navigation";
import SignupForm from "@/components/SignupForm";
import { getSessionUserId } from "@/server/session";
import styles from "@/styles/ui.module.css";

export default async function SignupPage() {
  const userId = await getSessionUserId();
  if (userId) redirect("/lists");

  return (
    <>
      <h1 className={styles.authTitle}>Create your account</h1>
      <SignupForm />
      <p className={styles.authSwitch}>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </>
  );
}
