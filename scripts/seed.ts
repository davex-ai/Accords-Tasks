import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const email = process.env.SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_PASSWORD;

  if (!email || !password) {
    console.error("Set SEED_EMAIL and SEED_PASSWORD in your environment before running the seed.");
    process.exitCode = 1;
    return;
  }
  if (password.length < 8) {
    console.error("SEED_PASSWORD must be at least 8 characters.");
    process.exitCode = 1;
    return;
  }

  const { eq } = await import("drizzle-orm");
  const { auth } = await import("../src/server/auth");
  const { db, closeDb } = await import("../src/server/db/client");
  const schema = await import("../src/server/db/schema");
  const { createList, getListWithItems, getLists } = await import(
    "../src/server/data/lists"
  );
  const { createItem, setItemDone } = await import(
    "../src/server/data/items"
  );

  try {
    let [account] = await db
      .select()
      .from(schema.user)
      .where(eq(schema.user.email, email))
      .limit(1);

    if (!account) {
      await auth.api.signUpEmail({
        body: { email, password, name: "CalmDo Judge" },
      });
      [account] = await db
        .select()
        .from(schema.user)
        .where(eq(schema.user.email, email))
        .limit(1);
    }

    if (!account) {
      throw new Error("Could not create or find the seed account.");
    }

    const listName = "Welcome to CalmDo";
    let list = (await getLists(account.id)).find((candidate) => candidate.name === listName);
    if (!list) {
      const created = await createList(account.id, listName);
      if (!created) throw new Error("Could not create the seed list.");
      list = created;
    }

    const detail = await getListWithItems(account.id, list.id);
    const existingTitles = new Set((detail?.items ?? []).map((item) => item.title));

    const seedItems = [
      {
        title: "Try Focus mode for one calm task at a time",
        tag: "red" as const,
        done: false,
      },
      {
        title: "Tap the circle next to a task to mark it done",
        tag: "yellow" as const,
        done: false,
      },
      {
        title: "Look around CalmDo — this list is yours",
        tag: "green" as const,
        done: false,
      },
      {
        title: "This example task is already done",
        tag: "yellow" as const,
        done: true,
      },
    ];

    for (const item of seedItems) {
      if (existingTitles.has(item.title)) continue;
      const created = await createItem(account.id, list.id, {
        title: item.title,
        tag: item.tag,
        remindAt: null,
      });
      if (!created) throw new Error(`Could not create seed item: ${item.title}`);
      if (item.done) {
        await setItemDone(account.id, list.id, created.id, true);
      }
    }

    const finalDetail = await getListWithItems(account.id, list.id);
    console.log(`Seed complete for ${email}.`);
    console.log(
      `List "${listName}" has ${finalDetail?.items.length ?? 0} items (${finalDetail?.list.openCount ?? 0} open).`,
    );
  } finally {
    await closeDb();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
