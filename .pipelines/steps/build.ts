import { steps } from "@olivervea/pipelines";
import { GITHUB_TOKEN, REGISTRY_MAP } from "../shared";

export const source = steps.gitHubSource({
  name: "source",
  description: "Fetches the commit from GitHub.",
  token: GITHUB_TOKEN,
});

export const buildServer = steps.imageBuild({
  name: "build-server",
  description: "Builds the game server image with kaniko; the Catch2 suite runs inside the build.",
  repository: "olve-slimerepublics",
  cacheRepo: "registry.ovea.pro/olve-slimerepublics/cache",
  stallTimeoutSeconds: 600,
  registryMap: REGISTRY_MAP,
  timeoutSeconds: 3600,
});

export const buildWeb = steps.imageBuild({
  name: "build-web",
  description: "Builds the web image (the client behind nginx, which proxies /ws to the server) with kaniko.",
  repository: "olve-slimerepublics-web",
  context: "src/frontend",
  cacheRepo: "registry.ovea.pro/olve-slimerepublics-web/cache",
  registryMap: REGISTRY_MAP,
  timeoutSeconds: 1200,
});
