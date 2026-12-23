# Run it safely

Best first. Say in the report which one you used, and what it cannot show.

1. **A throwaway copy** (`mode: full`). A separate checkout (never the user's working tree: other threads may be in it), a local database made from the product's own migrations, seed data you make up. Everything can be pressed, also delete and send. Give it its own ports and its own env file, and check twice that no address in it is production.
2. **A preview with mocks.** Press what is mocked; `deny` the rest.
3. **The live site** (`mode: safe`, the default). Only GET, HEAD and OPTIONS leave the browser; everything else is stopped and noted. Only pages anyone may see, or an account the user gave you for this. Never real people's accounts.

Seed data decides what you find. Make at least: a new user with nothing · a normal user · a heavy user at every collection's ceiling (long names, the biggest real numbers; [volume.md](volume.md)) · something broken (a failed connection, an expired link, masked data) · each kind of admin. Names must be plainly made up ("Example Outdoor Co.").

Sign-in: one `login.mjs` in the audit folder (`export default async ({ page, base, role }) => …`), and `"login"`, `"storage"` on each role. The crawl signs in again when a session is old. `auth/` is never committed.

A protected preview (a login wall before the app): ask the user for the host's automation bypass secret, not a personal access token, and pass it only in the environment, `UXA_HEADERS='{"<header>":"<secret>"}'`. The crawl and probes send these headers to the app's own address only (`base`), never to another host. Read it from where the user put it, never print it, and delete that file when done.

Never: real credentials in a file · a request that names the user or the product to an outside service · a real email, text message or payment.
