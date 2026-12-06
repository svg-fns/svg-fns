import { existsSync, readdirSync } from "node:fs";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["vitest.setup.ts"],
    projects: readdirSync("./packages", { withFileTypes: true })
      .filter((dirent) => dirent.isDirectory() && dirent.name !== "convert")
      .map(({ name }) => {
        const pkgDir = `./packages/${name}`;
        const hasLocalConfig =
          existsSync(`${pkgDir}/vitest.config.ts`) ||
          existsSync(`${pkgDir}/vitest.config.mts`);

        if (hasLocalConfig) {
          return `packages/${name}`;
        }

        return {
          extends: true,
          test: {
            name,
            include: [`packages/${name}/src/**/*.test.{ts,tsx}`],
            environment: "jsdom",
          },
        };
      }),
    coverage: {
      include: ["packages/**/src/**"],
      exclude: [
        "packages/**/src/**/index.ts",
        "packages/**/src/**/types.ts",
        "packages/**/src/**/*.test.*",
        "packages/**/src/**/declaration.d.ts",
        "packages/convert/**/*.*",
      ],
      reporter: ["lcovonly", "text"],
    },
  },
});
