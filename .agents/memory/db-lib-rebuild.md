---
name: DB lib rebuild pattern
description: After any new export in lib/db/src/schema/index.ts, run typecheck:libs before leaf checks or they will see stale declarations
---

After adding a new table export to `lib/db/src/schema/index.ts`, leaf workspace packages (api-server, dcore-publisher) won't see the new export until lib declarations are rebuilt.

**Why:** The workspace uses composite libs with emitted declarations. Leaf artifacts import from the built `.d.ts` files, not from source. If you add `estimatesTable` to the schema but skip the lib rebuild, every import of `@workspace/db` in api-server will report "has no exported member 'estimatesTable'".

**How to apply:** Always run `pnpm run typecheck:libs` immediately after modifying any file under `lib/*/src/`. Then run the full `pnpm run typecheck` to confirm leaf packages are clean. The API server build (esbuild) will also bundle correctly after this.
