import { defineRailway, github, project, service } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "pwa";
export default defineRailway(() => {
  const pwa = service("pwa", {
    source: github("Desarrollo-ICC/pwa", { branch: "main", checkSuites: false }),
    build: { buildEnvironment: "V3", builder: "NIXPACKS" },
    start: "npm run start",
    replicas: { "sfo": 1 },
  });

  return project("termaschillan", {
    variables: { managed: false },
    resources: [pwa],
  });
});
