import { submitIndexNow } from "../src/lib/indexnow";

// Sends menulala.com's pages to IndexNow by hand. The daily cron
// (/api/cron/indexnow) covers what changed in the last two days; this is for
// the first submission and for after a big change.
//
//   npm run indexnow -- --dry-run          lists what would be sent
//   npm run indexnow                       pages modified in the last 2 days
//   npm run indexnow -- --all              every page in the sitemap
//
// Needs no secret: the key is public (public/<key>.txt). It reads the
// sitemap in production, so it only sends what is already live.

const args = new Set(process.argv.slice(2));

submitIndexNow({
  origin: "https://menulala.com",
  all: args.has("--all"),
  dryRun: args.has("--dry-run"),
}).then((result) => {
  if (!result.ok) {
    console.error(`indexnow: falhou (${result.error})`);
    process.exitCode = 1;
    return;
  }
  for (const url of result.urls) console.log(url);
  if ("skipped" in result) {
    console.log(`indexnow: nada enviado (${result.skipped}; ${result.urls.length} URLs)`);
  } else {
    console.log(`indexnow: ${result.submitted} URLs enviadas (HTTP ${result.status})`);
  }
});
