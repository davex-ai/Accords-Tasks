import { revalidatePath } from "next/cache";

export function revalidateListsPaths(): void {
  revalidatePath("/lists");
  revalidatePath("/focus");
}

export function revalidateListPaths(listId: string): void {
  revalidatePath("/lists");
  revalidatePath(`/lists/${listId}`);
  revalidatePath("/focus");
}
