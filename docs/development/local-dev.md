# Local Development

This document explains how to run, build, and test the V1 platform on a
fresh checkout.

## Prerequisites

- **Node.js >= 22.17.1** (pinned via `.nvmrc`; Node 20.x is known to fail
  during `pnpm install` — see [ADR 0004](../adr/0004-node-22-pin.md) and
  the Troubleshooting section)
- **pnpm 11.7.0** (`corepack enable` once after cloning to pin pnpm)
- (Optional) Rust toolchain for Tauri desktop builds

To pick up the right versions automatically:

```bash
nvm install   # reads .nvmrc
nvm use
corepack enable
```

## Install

```bash
pnpm install
```

## Run the dev stack

```bash
pnpm dev
```

This boots:

- BFF on http://localhost:3001
- Web app on http://localhost:5173

The Tauri desktop app does not auto-start. Launch it explicitly:

```bash
pnpm --filter @dt/desktop dev
```

There is also a one-shot script that boots the web, BFF and the Tauri
desktop shell together:

```bash
pnpm dev:all
```

`dev:all` is implemented as `turbo run dev --filter=!@dt/web`. The
reason `@dt/web` is excluded is that `@dt/desktop`'s Tauri config sets
`beforeDevCommand: pnpm --filter @dt/web dev`, so Tauri starts its own
Vite dev server on port 5173 when the desktop shell launches. Running
both `@dt/web` and `@dt/desktop` through Turbo would race for the same
port. The Tauri-owned Vite is the canonical one in this mode.


## Scripts

```bash
pnpm build               # production build via Turbo
pnpm test                # run all package unit tests
pnpm typecheck           # strict TypeScript check across the workspace
pnpm verify:documents    # document-schema/shell/modules + app-shell typecheck+test
pnpm lint                # eslint
pnpm clean               # remove build artifacts and node_modules
```

Use `pnpm verify:documents` while iterating on单据 modules. Prefer it over
full-workspace `pnpm typecheck` / `pnpm test` for that loop; CI and
pre-push still run the full gate.

## Per-package checks

```bash
pnpm --filter @dt/contracts test
pnpm --filter @dt/device-domain test
pnpm --filter @dt/scene-domain test
pnpm --filter @dt/api-client test
pnpm --filter @dt/engine-sdk test
pnpm --filter @dt/document-modules test
pnpm --filter @dt/bff dev
pnpm --filter @dt/web dev
pnpm --filter @dt/desktop dev
```

## Environment variables

### Deploy targets (test / staging / production)

| Layer | Mechanism |
| --- | --- |
| Web (build-time) | Vite `--mode` reads `apps/web/.env.<mode>`. Docker: `DT_DEPLOY_ENV` build-arg (same name). `VITE_DEPLOYMENT_ENVIRONMENT` is baked into the bundle. |
| BFF (runtime) | `DEPLOYMENT_ENVIRONMENT=test\|staging\|production` (`readAppEnv`). `NODE_ENV` stays `development` / `production` / `test` for Node semantics. |
| Compose | `.env`: `DEPLOYMENT_ENVIRONMENT` + `DT_DEPLOY_ENV` (rebuild web when changed). |
| Kubernetes | `values-test.yaml`, `values-staging.yaml`, `values-prod.yaml` set `bff.config.deploymentEnvironment`; web image must be built with matching `DT_DEPLOY_ENV`. |

Root shortcuts:

```bash
pnpm build:web:staging      # vite build --mode staging
pnpm build:web:production   # default production bundle
```

Web app:

- `VITE_BFF_URL` — empty in staged/prod builds (same-origin `/api/` proxy); dev defaults to `http://localhost:3001` when unset.
- `VITE_AUTH_MODE` — `mock` or `oidc` (see `apps/web/.env.<mode>`).

BFF:

- `PORT` - defaults to `3001`.
- `LOG_LEVEL` - one of `debug`, `info`, `warn`, `error`.
- `CORS_ALLOWED_ORIGINS` - comma-separated allowlist of
  origins permitted to call the BFF cross-origin. Defaults to
  `http://localhost:5173,http://localhost:1420` in
  development (Vite + Tauri). Production deployments MUST
  set this explicitly; an unset value in production is
  treated as "deny all cross-origin", which is the safe
  default. Added in V3.5 Track K -- see
  [ADR 0018](../adr/0018-v3.5-i18n.md).

WebSocket auth (V3.5 Track K T8.2):

- The `/api/stream` endpoint requires a bearer token (V3.3 added the
  tenant gate). The browser WebSocket API does not allow setting
  arbitrary request headers, so the client tunnels the token through
  the `Sec-WebSocket-Protocol` subprotocols list as `bearer, <token>`.
  The BFF's `subprotocolAuth` middleware reads it back and injects it
  into the `Authorization` header, so the existing `requiresTenantScope`
  gate works on the upgrade path. There is no separate env var to
  configure -- the token always comes from the login response, and the
  path is automatic once a user is authenticated.

Desktop (Tauri):

- Standard Tauri env vars. See Tauri docs.

## Running the dev stack with OIDC

`pnpm dev` defaults to `AUTH_PROVIDER=mock` (V2.3 behavior).

### Mock login as operator (ops device actions)

Toolbar login defaults to `viewer`. To exercise device actions in the
ops drawer, mint an operator session from the browser console (BFF on
http://localhost:3001):

```js
const res = await fetch('http://localhost:3001/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'op@example.com', roles: ['operator'] }),
});
const { session } = await res.json();
sessionStorage.setItem('dt:auth:token', session.token);
location.reload();
```

To exercise the V3.0 OIDC code path locally:

```bash
# Terminal 1: boot the dev OIDC IdP (default port 9999).
pnpm dev:oidc

# Terminal 2: boot the dev stack against the dev IdP.
AUTH_PROVIDER=oidc \
  OIDC_ISSUER_URL=http://localhost:9999 \
  OIDC_CLIENT_ID=digital-twin \
  OIDC_AUDIENCE=digital-twin-platform \
  OIDC_SCOPES="openid profile device:read scene:read" \
  pnpm dev
```

The login button now redirects to the dev IdP. Three built-in
test users are selectable via the `?as=<email>` query param on
the IdP authorize endpoint: `viewer@example.com`,
`operator@example.com`, `admin@example.com`. See
[`docs/development/oidc.md`](./oidc.md) for the full env-var
contract and the JWT claim shape.

`pnpm smoke:oidc` runs the full OIDC end-to-end against the dev
IdP from CI; use it as a sanity check after editing any auth-
related code.

## Project layout

```
apps/            # Web, Desktop, BFF
packages/        # Shared libraries
tooling/         # tsconfig presets
docs/            # Architecture, ADRs, dev guides
```

Viewport GLB kit (Scheme C) lives under
`apps/web/public/assets/viewport/` — see
[viewport-assets.md](./viewport-assets.md). Byte download/cache is owned by
`@dt/asset-system` (ensure → local URL → engine decode). After `pnpm dev`,
login and open `/ops` to see placeholders swap to CNC/sensor models.

## Adding a new package

1. Create `packages/<name>/package.json` and `tsconfig.json`.
2. Extend `../../tooling/tsconfig/base.json` (or `vue.json` for Vue).
3. Add the package to the workspace (`pnpm-workspace.yaml` already globs
   `packages/*`, so this is automatic).
4. Import it via the workspace alias: `"@dt/<name>": "workspace:*"`.

## Generating a Tauri updater keypair (local only)

If you are testing the desktop update flow end-to-end on your own
machine (V3.2 Track H), you need a local updater keypair. Run:

```bash
pnpm --filter @dt/desktop exec tauri signer generate -w ~/.tauri/dtp.key -p <your-password>
```

Then paste the contents of `~/.tauri/dtp.key.pub` into
`apps/desktop/src-tauri/tauri.conf.json` `plugins.updater.pubkey`.
Do **not** commit the `.key` file - the repo's `.gitignore` excludes
it, and the private key belongs in GitHub Actions secrets for CI use.
Full operator handoff, including macOS / Windows code-signing secrets
and rotation procedure, lives in
[desktop-signing.md](./desktop-signing.md).

## 企联网母猪死亡列表（QLW / MsSowDeathExpand）

The sow-death workbench can load the same OData list the reference product
uses at query time:

| Layer | URL / entity |
| --- | --- |
| Browser (reference) | `GET https://apiqlw.t.nxin.com/z/dbn/production-read/oq/MsSowDeathExpand` + `/$count` |
| This repo (integrated) | Web `DocumentDataPort` → BFF `GET /api/documents/sow-death/list` → same OData upstream |

Headers on the upstream call: `Authorization: bearer <jwt>`, `EnterDate: yyyy-MM`,
`Accept-Language: zh` (matching the reference app).

**企联网 hosts (BFF `QLW_BASE_URL` or `DEPLOYMENT_ENVIRONMENT`)**

| `DEPLOYMENT_ENVIRONMENT` | Host |
| --- | --- |
| `test` | `https://apiqlw.t.nxin.com` |
| `staging` | `https://apiqlw.p.nxin.com` |
| `production` | `https://apiqlw.nxin.com` |

Helm overlays (`values-test` / `values-staging` / `values-prod`) set `bff.config.qlwBaseUrl`
to the same hosts. BFF appends `/z/dbn/production-read` for sow-death OData.

**Local wiring**

1. **BFF** — copy and edit `QLW_BEARER_TOKEN` (gitignored):

   ```bash
   cp apps/bff/.env.local.example apps/bff/.env.local
   ```

   `pnpm --filter @dt/bff dev` loads `.env.local` via `tsx --env-file-if-exists`.
   Set `DEPLOYMENT_ENVIRONMENT=test` and/or `QLW_BASE_URL` as needed.

2. JWT: **zdbnqlw.t.nxin.com** → 母猪死亡 → **查询** → DevTools → `MsSowDeathExpand`
   → copy `Authorization` into **`apps/bff/.env.local`** → `QLW_BEARER_TOKEN`.

3. `pnpm dev` — mock login → **母猪死亡** → **查询**. The web app always routes
   sow-death **list** through the BFF (`createBffDocumentPort`); no web env switch.

企联网 JWT 仅由 BFF `QLW_BEARER_TOKEN` 持有，浏览器不转发。

Mutations (save/delete/audit) are still memory/demo unless extended to QLW write APIs.

## Troubleshooting

- **Browser shows "No 'Access-Control-Allow-Origin' header"** - the web app at
  `http://localhost:5173` and the BFF at `http://localhost:3001` are on
  different origins. The BFF's CORS middleware allowlists Vite + Tauri
  dev ports in development (added in V3.5 Track K). If you hit this in
  production, set `CORS_ALLOWED_ORIGINS=https://your-app-origin`
  explicitly. See [ADR 0018](../adr/0018-v3.5-i18n.md).
- **WebSocket shows "WebSocket connection to ws://... failed"** - the BFF's
  `/api/stream` requires a bearer token (V3.3 added the tenant gate), but
  browser WebSocket protocol forbids setting arbitrary request headers.
  The client (useDeviceStream) tunnels the token through the
  `Sec-WebSocket-Protocol` subprotocols list as `bearer, <token>`; the
  BFF's `subprotocolAuth` middleware reads it back and injects it into
  Authorization. This is automatic -- if you see this error in the
  console, log in first (the toolbar's "Sign in (dev)" button) and the
  status dot in the toolbar should turn green. Added in V3.5 Track K
  T8.2.
- **Marketplace panel logs `GET /api/plugins 401 AUTH_SESSION_EXPIRED`
  (or the panel silently fails to load) even after a successful login** -
  `createFetchMarketplaceApi` (the V3.4 fetch wrapper used by
  `MarketplacePanel`) historically used `globalThis.fetch` without
  injecting the auth bearer token, so every call to the BFF marketplace
  routes was bounced by `requiresTenantScope` with 401. The V3.5
  follow-up (4.5.2) added an optional `getAuthToken` option, and
  `MarketplacePanel` wires it to `authStore.token`. If you see this
  error in the console, confirm the host is on 4.5.2 or later; custom
  hosts that call `createFetchMarketplaceApi` directly must pass
  `getAuthToken: () => authStore.token` (the same callback the
  `useDeviceStream` WebSocket path uses) so the HTTP and WebSocket
  transports share one source of truth for the bearer token.
- **Vite dev server won't start** - check that port 5173 is free.
- **BFF unreachable from web** - confirm the URL in `apps/web/.env` or
  `VITE_BFF_URL` matches the BFF's `PORT`.
- **Tests fail in `@dt/engine-sdk`** - the test suite uses `jsdom`; make
  sure the dev dependency installed correctly.
- **Tauri build complains about icons** - the V1 placeholder icons are
  1x1 transparent PNGs. Replace them with real assets before shipping.
- **`pnpm install` fails on Node 20.x** - upgrade to Node 22.17.1 or
  newer (`nvm use` from the repo root). The 20.x line is not supported
  in V1; see [ADR 0004](../adr/0004-node-22-pin.md).
- **`pnpm smoke:oidc` fails with "bff port 3001 already in use"** -
  another process (often a leftover `pnpm dev`) is bound to 3001.
  Kill it before re-running the smoke, or set `BFF_PORT=<other>`.
