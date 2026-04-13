import { build } from "esbuild";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/assets", { recursive: true });

await build({
  entryPoints: ["src/main.jsx"],
  bundle: true,
  format: "iife",
  outfile: "dist/assets/app.js",
  minify: true,
  target: ["es2018"],
  jsx: "automatic",
  define: {
    "process.env.NODE_ENV": '"production"',
  },
});

writeFileSync(
  "dist/index.html",
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MyIELTS</title>
    <meta name="description" content="IELTS listening practice app with bundled audio, dataset, and static deployment support." />
  </head>
  <body style="margin:0">
    <div id="root"></div>
    <script src="./assets/app.js"></script>
  </body>
</html>
`,
);

if (existsSync("public")) {
  cpSync("public", "dist", { recursive: true });
}
