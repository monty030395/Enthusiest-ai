// Server-side only — imports the Blob SDK and reads BLOB_READ_WRITE_TOKEN.
// Never import this from a "use client" module.
//
// Feedback lives in the same private Blob store as shared links, under its
// own prefix. The daily purge cron deletes items 30 days after upload,
// whether or not the Feedback Sorter has exported them.
import { put, get, list } from "@vercel/blob";
import { FEEDBACK_PREFIX, type FeedbackItem } from "./feedback";
import { newShareId } from "./shareStore";

const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

// Same rule as shareStore: without a Blob store, `npm run dev` writes to the
// OS temp dir. Never used in production.
const localFallbackActive = () => !hasBlob() && process.env.NODE_ENV !== "production";

async function localDir() {
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { mkdir } = await import("node:fs/promises");
  const dir = join(tmpdir(), "motormind-feedback");
  await mkdir(dir, { recursive: true });
  return { dir, join };
}

export function feedbackStoreConfigured(): boolean {
  return hasBlob() || localFallbackActive();
}

function itemName(item: FeedbackItem): string {
  return `${item.submittedAt.replace(/[:.]/g, "-")}-${newShareId(6)}.json`;
}

export async function putFeedback(item: FeedbackItem): Promise<void> {
  const name = itemName(item);
  const body = JSON.stringify(item);

  if (localFallbackActive()) {
    const { writeFile } = await import("node:fs/promises");
    const { dir, join } = await localDir();
    await writeFile(join(dir, name), body, "utf8");
    return;
  }

  await put(`${FEEDBACK_PREFIX}${name}`, body, {
    access: "private",
    addRandomSuffix: false,
    contentType: "application/json",
  });
}

// Oldest first, so the Sorter appends to its log in order
export async function listFeedbackSince(sinceMs: number): Promise<FeedbackItem[]> {
  const items: FeedbackItem[] = [];

  if (localFallbackActive()) {
    const { readdir, readFile } = await import("node:fs/promises");
    const { dir, join } = await localDir();
    for (const name of await readdir(dir)) {
      try {
        const item = JSON.parse(await readFile(join(dir, name), "utf8")) as FeedbackItem;
        if (Date.parse(item.submittedAt) >= sinceMs) items.push(item);
      } catch {
        // Skip anything unreadable rather than fail the whole export
      }
    }
  } else if (hasBlob()) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: FEEDBACK_PREFIX, cursor, limit: 1000 });
      for (const blob of page.blobs) {
        if (new Date(blob.uploadedAt).getTime() < sinceMs) continue;
        try {
          const result = await get(blob.pathname, { access: "private" });
          if (!result || result.statusCode !== 200) continue;
          items.push((await new Response(result.stream).json()) as FeedbackItem);
        } catch {
          // As above
        }
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }

  return items.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
}
