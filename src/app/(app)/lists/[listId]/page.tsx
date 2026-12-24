import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ItemComposer from "@/components/ItemComposer";
import ItemRow from "@/components/ItemRow";
import { getListWithItems } from "@/server/data/lists";
import { getSessionUserId } from "@/server/session";
import { toItemDTO } from "@/lib/serialize";
import styles from "@/styles/ui.module.css";

export default async function ListDetailPage({
  params,
}: {
  params: Promise<{ listId: string }>;
}) {
  const { listId } = await params;
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const data = await getListWithItems(userId, listId);
  if (!data) notFound();

  const { list, items } = data;

  return (
    <section className={styles.stack}>
      <div>
        <Link href="/lists" className={styles.backLink}>
          ← All lists
        </Link>
        <h1 className={styles.pageTitle}>{list.name}</h1>
        <p className={styles.muted}>
          {list.openCount} open {list.openCount === 1 ? "task" : "tasks"}
        </p>
      </div>

      <ItemComposer listId={list.id} />

      {items.length === 0 ? (
        <div className={styles.empty}>
          <h2>Nothing here yet</h2>
          <p>Add a task above. You can speak it or type it.</p>
        </div>
      ) : (
        <ul className={styles.itemList}>
          {items.map((item) => (
            <ItemRow key={item.id} listId={list.id} item={toItemDTO(item)} />
          ))}
        </ul>
      )}
    </section>
  );
}
