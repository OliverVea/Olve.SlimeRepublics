# CLAUDE.md

See [docs/tech-design.md](docs/tech-design.md) for how the system is put together.

## Commands

```bash
# Server (src/backend)
cmake --preset debug && cmake --build build   # build
ctest --test-dir build                        # tests (Catch2)
./build/slime_server                           # run, ws://localhost:9001

# Client (src/frontend)
npm run dev                                   # http://localhost:5173
npm test && npm run lint && npm run build     # tests, Biome, typecheck + bundle

# Contract (src/schema)
./generate.sh                                 # regenerate the TypeScript types after a .fbs change
```

## Conventions

- **No AI hands in the C++ or the schema.** Oliver writes the C++ (`src/backend/src`,
  `tests`) and the schema (`src/schema/*.fbs`) by hand. Do not write or rewrite either unless
  asked; explain, review and suggest instead. Build files, scripts and the client are fair game.
- **The schema is the contract.** Every message is defined in `src/schema/*.fbs`. A contract
  change starts with Oliver's schema edit, then regeneration; never hand-edit
  `src/frontend/src/generated/**`.
- **`src/game` must not depend on the network.** The `slime_world` target does not link
  uWebSockets, and CMake enforces it. Keep the simulation testable headless.
- **Socket callbacks never mutate the world.** They enqueue events; the tick applies them.
- C++23 on g++-14 (Ubuntu's g++-13 lacks `std::ranges::to`). Dependencies come from `vcpkg.json`,
  pinned by `builtin-baseline`.
- flatc, the C++ flatbuffers headers and the `flatbuffers` npm package are pinned to the same
  version. See `src/schema/README.md` before bumping any of them.

## Publishing

- Agents land their own changes without review. GitHub requires a PR on `main`: open one, and once the
  client checks (`npm test && npm run lint && npm run build`) pass, plus `ctest` when the change touches the
  server build, merge it yourself (squash).

## Deploy

Olve.Pipelines v2 (pipeline "Olve.SlimeRepublics" on `pipelines-v2-private.ovea.pro`), defined
in `.pipelines/pipeline.ts`. A push to `main` builds two images and deploys beta
(`slimes-beta.ovea.pro`, Tailscale) then prod (`slimes.ovea.pro`, Cloudflare tunnel), with no
manual step: source → build-server ∥ build-web ∥ test → deploy-beta → beta-test →
deploy-prod → prod-test. `pl dev describe` prints it; `pl run get "Olve.SlimeRepublics#<n>"`
shows a run.

- `Dockerfile` (repo root): the game server on Debian trixie. The Catch2 suite runs inside the
  image build, so a failing test fails the build.
- `src/frontend/Dockerfile` + `nginx.conf`: the client behind nginx, which proxies `/ws` to
  the server. The client is built with `VITE_WS_URL=/ws`. `test` runs Biome, Vitest and the
  typecheck + build.
- `beta-test` opens a socket and checks the client through the beta host, then bots play on
  beta for a minute (`src/frontend/scripts/smoke.ts`, `npm run smoke`). A failure stops prod.
- `prod-test` is read-only: the client and its bundle, and one short-lived socket.
- `helm/`: both Deployments, their Services and NetworkPolicies. The server stays at one replica
  with `Recreate`; the world is in memory and is lost on every deploy. The web pod admits only
  Traefik, so the tests go through the hostnames.

The hostnames are routed in the Olve.Homelab edge chart, not here.

Pull requests get `olve/ci` from `.pipelines/ci.ts`: the deploy's build stage (build-server with ctest inside,
build-web, test), publishing nothing. Renovate (`renovate.json`) merges its own PRs once that is green, except
flatbuffers + flatc, which wait for a hand merge (the vcpkg baseline that fixes the C++ side moves by hand).
