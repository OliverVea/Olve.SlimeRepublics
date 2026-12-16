import { checks } from "@olivervea/pipelines";
import { GITHUB_TOKEN } from "./shared";
import { buildServer, buildWeb, source } from "./steps/build";
import { test } from "./steps/test";

// The deploy's own build stage: the server image (CMake + vcpkg, Catch2 via ctest inside the build, with the
// deploy's kaniko layer cache so vcpkg rebuilds only when vcpkg.json changes), the web image, and the client
// checks. The images stay tarballs in the run; nothing is pushed or deployed.
export const ci = checks({
  description: "Builds the server image (ctest runs inside it) and the web image, and runs the client checks (Biome, Vitest, typecheck + build), like a deploy's build stage; publishes nothing.",
  secrets: [GITHUB_TOKEN],
})
  .stage([source, from => ({ repo: from.input.repo, sha: from.input.sha })])
  .stage(buildServer, buildWeb, test);
