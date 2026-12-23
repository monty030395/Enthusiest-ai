// Server-side only — imports the Blob SDK and reads BLOB_READ_WRITE_TOKEN.
// Never import this from a "use client" module.
//
// One empty private file per finished check or failure, in the same Blob store as
// shared links and feedback. See checkStats.ts for what the name holds. The
// daily purge cron deletes them after CHECKS_TTL_DAYS.
import { put, list } from "@vercel/blob";
import { CHECKS_PREFIX, checkPathname, collectPages, failurePathname, type Failure, type Source } from "./checkStats";
import { nzDay } from "./dailyCap";
import { newShareId } from "./shareStore";

const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

// Same rule as shareStore: without a Blob store, `npm run dev` writes to the
// OS temp dir. Never used in production.
const localFallbackActive = () => !hasBlob() && process.env.NODE_ENV !== "production";

async function localRoot() {
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  return { root: join(tmpdir(), "motormind-checks"), join };
}

// Never throws: a lost count is not worth failing anyone's check over
export async function recordCheck(source: Source): Promise<void> {
  await save(() => checkPathname(nzDay(Date.now()), source, newShareId(6)));
}

export async function recordFailure(failure: Failure, source: Source): Promise<void> {
  await save(() => failurePathname(nzDay(Date.now()), failure, source, newShareId(6)));
}

async function save(name: () => string): Promise<void> {
  try {
    const pathname = name();

    if (localFallbackActive()) {
      const { mkdir, writeFile } = await import("node:fs/promises");
      const { dirname } = await import("node:path");
      const { root, join } = await localRoot();
      const file = join(root, pathname);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, "{}", "utf8");
      return;
    }

    await put(pathname, "{}", {
      access: "private",
      addRandomSuffix: false,
      contentType: "application/json",
    });
  } catch (err) {
    console.error("Check count not saved:", err);
  }
}

export async function listCheckPathnames(day: string): Promise<string[]> {
  const prefix = `${CHECKS_PREFIX}${day}/`;

  if (localFallbackActive()) {
    const { readdir } = await import("node:fs/promises");
    const { root, join } = await localRoot();
    try {
      return (await readdir(join(root, prefix))).map((name) => `${prefix}${name}`);
    } catch (err) {
      // No folder means no checks that day
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw err;
    }
  }

  return collectPages(async (cursor) => {
    const page = await list({ prefix, cursor, limit: 1000 });
    return {
      pathnames: page.blobs.map((blob) => blob.pathname),
      next: page.hasMore ? page.cursor : undefined,
    };
  });
}
