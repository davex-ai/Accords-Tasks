import { TAG_META, type ItemTag } from "@/lib/tags";
import styles from "@/styles/ui.module.css";

export default function TagLabel({ tag }: { tag: ItemTag }) {
  const className =
    tag === "red"
      ? styles.tagRed
      : tag === "yellow"
        ? styles.tagYellow
        : styles.tagGreen;

  return (
    <span className={`${styles.tag} ${className}`} data-tag={tag}>
      {TAG_META[tag].label}
    </span>
  );
}
