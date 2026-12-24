import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getSessionUserId } from "@/server/session";
import styles from "@/styles/ui.module.css";

export default async function LoginPage() {
  const userId = await getSessionUserId();
  if (userId) redirect("/lists");

  return (
    <>
      <h1 className={styles.authTitle}>Log in</h1>
      <LoginForm />
      <p className={styles.authSwitch}>
        New to CalmDo? <Link href="/signup">Create an account</Link>
      </p>
    </>
  );
}
