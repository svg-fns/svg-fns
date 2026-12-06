import { rdiPlugin } from "esbuild-plugin-rdi";
import { defineConfig, type Options } from "tsup";

export default defineConfig(
  (options: Options) =>
    ({
      format: ["cjs", "esm"],
      target: "es2022",
      dts: !process.env["VERCEL"] && !process.env["NO_DTS"],
      tsconfig: "../../tsconfig.build.json",
      entry: ["./src/index.ts", "./src/server.ts"],
      sourcemap: false,
      clean: !options.watch,
      bundle: true,
      minify: !options.watch,
      esbuildPlugins: [rdiPlugin()],
      ...options,
    }) as Options,
);
