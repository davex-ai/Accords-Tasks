import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ClearCompletedButton from "@/components/ClearCompletedButton";
import ItemComposer from "@/components/ItemComposer";
import ItemRow from "@/components/ItemRow";
import { getListWithItems } from "@/server/data/lists";
import { getSessionUserId } from "@/server/session";
import { toItemDTO } from "@/lib/serialize";
import styles from "@/styles/ui.module.css";

type Filter = "all" | "open" | "done";

const FILTER_LABELS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
];

function normalizeFilter(value: string | string[] | undefined): Filter {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "open" || raw === "done" ? raw : "all";
}

export default async function ListDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ listId: string }>;
  searchParams: Promise<{ filter?: string | string[] }>;
}) {
  const { listId } = await params;
  const { filter } = await searchParams;
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const data = await getListWithItems(userId, listId);
  if (!data) notFound();

  const { list, items } = data;
  const activeFilter = normalizeFilter(filter);
  const doneCount = items.filter((item) => item.done).length;
  const visibleItems =
    activeFilter === "open"
      ? items.filter((item) => !item.done)
      : activeFilter === "done"
        ? items.filter((item) => item.done)
        : items;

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

      {items.length > 0 && (
        <div className={styles.filterRow}>
          <nav aria-label="Filter tasks" className={styles.filterNav}>
            {FILTER_LABELS.map((option) => {
              const href =
                option.value === "all"
                  ? `/lists/${list.id}`
                  : `/lists/${list.id}?filter=${option.value}`;
              const isActive = activeFilter === option.value;
              return (
                <Link
                  key={option.value}
                  href={href}
                  className={`${styles.filterLink} ${
                    isActive ? styles.filterActive : ""
                  }`}
                  aria-current={isActive ? "page" : undefined}
                >
                  {option.label}
                </Link>
              );
            })}
          </nav>
          {doneCount > 0 && (
            <ClearCompletedButton listId={list.id} doneCount={doneCount} />
          )}
        </div>
      )}

      {items.length === 0 ? (
        <div className={styles.empty}>
          <h2>Nothing here yet</h2>
          <p>Add a task above. You can speak it or type it.</p>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className={styles.empty}>
          <h2>{activeFilter === "done" ? "No done tasks yet" : "No open tasks"}</h2>
          <p>
            {activeFilter === "done"
              ? "Tasks you finish will show up here."
              : "Everything in this list is done. Enjoy the quiet."}
          </p>
          <Link href={`/lists/${list.id}`} className={styles.buttonSecondary}>
            Show all
          </Link>
        </div>
      ) : (
        <ul className={styles.itemList}>
          {visibleItems.map((item) => (
            <ItemRow key={item.id} listId={list.id} item={toItemDTO(item)} />
          ))}
        </ul>
      )}
    </section>
  );
}
