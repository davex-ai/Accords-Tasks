import Link from "next/link";
import { redirect } from "next/navigation";
import FocusActions from "@/components/FocusActions";
import FocusStuckButton from "@/components/FocusStuckButton";
import FiveMinuteTimer from "@/components/FiveMinuteTimer";
import LocalTime from "@/components/LocalTime";
import TagLabel from "@/components/TagLabel";
import { getFocusTasks } from "@/server/data/items";
import { getSessionUserId } from "@/server/session";
import styles from "@/styles/ui.module.css";

export default async function FocusPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const tasks = await getFocusTasks(userId);
  const task = tasks[0] ?? null;

  return (
    <section className={styles.stack}>
      <div className={styles.stackSmall}>
        <h1 className={styles.pageTitle}>Focus</h1>
        <p className={styles.muted}>One task at a time. No rush.</p>
      </div>

      {task ? (
        <div className={styles.focusCard}>
          <TagLabel tag={task.tag} />
          <p className={styles.focusTask}>
            {task.firstStep ? task.firstStep.title : task.title}
          </p>
          {task.firstStep && (
            <p className={styles.focusMeta}>Tiny step from: {task.title}</p>
          )}
          <p className={styles.focusMeta}>From {task.listName}</p>
          {task.remindAt && (
            <p className={styles.focusMeta}>
              Reminder: <LocalTime date={task.remindAt} />
            </p>
          )}
          <FocusActions listId={task.listId} itemId={task.id} />
          <div className={styles.buttonRow}>
            <FocusStuckButton listId={task.listId} itemId={task.id} />
          </div>
          <FiveMinuteTimer />
        </div>
      ) : (
        <div className={styles.empty}>
          <h2>All clear</h2>
          <p>There are no open tasks right now. Enjoy the quiet.</p>
          <Link href="/lists" className={styles.button}>
            Back to lists
          </Link>
        </div>
      )}
    </section>
  );
}
