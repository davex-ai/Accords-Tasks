import Link from "next/link";
import { redirect } from "next/navigation";
import CreateListForm from "@/components/CreateListForm";
import ListActions from "@/components/ListActions";
import { getLists } from "@/server/data/lists";
import { getSessionUserId } from "@/server/session";
import styles from "@/styles/ui.module.css";

export default async function ListsPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const allLists = await getLists(userId);

  return (
    <section className={styles.stack}>
      <div className={styles.stackSmall}>
        <h1 className={styles.pageTitle}>Your lists</h1>
        <p className={styles.muted}>
          One calm place at a time. Tap a list to see its tasks.
        </p>
      </div>

      <CreateListForm />

      {allLists.length === 0 ? (
        <div className={styles.empty}>
          <h2>No lists yet</h2>
          <p>Create your first list above — for example “Today” or “Home”.</p>
        </div>
      ) : (
        <ul className={styles.listGrid}>
          {allLists.map((list) => (
            <li key={list.id} className={styles.listCard}>
              <div className={styles.row}>
                <Link href={`/lists/${list.id}`} className={styles.listTitle}>
                  {list.name}
                </Link>
                <span className={styles.count}>
                  {list.openCount} open {list.openCount === 1 ? "task" : "tasks"}
                </span>
              </div>
              <ListActions listId={list.id} name={list.name} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
