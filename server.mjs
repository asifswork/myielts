import { spawnSync } from "node:child_process";
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const distRoot = join(projectRoot, "dist");
const publicRoot = join(projectRoot, "public");
const sourceAudioRoot = process.env.IELTS_AUDIO_ROOT || join(publicRoot, "audio");
const sourceDataset =
  process.env.IELTS_DATASET || join(publicRoot, "data", "normalized_sections.json");
const port = Number(process.env.PORT || 4173);

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
};

function buildApp() {
  const result = spawnSync(process.execPath, [join(projectRoot, "build.mjs")], {
    cwd: projectRoot,
    stdio: "inherit",
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function safeJoin(baseDir, requestPath) {
  const absoluteBase = resolve(baseDir);
  const candidate = resolve(baseDir, `.${requestPath}`);
  return candidate.startsWith(absoluteBase) ? candidate : null;
}

function existingFile(...paths) {
  for (const path of paths) {
    if (path && existsSync(path) && statSync(path).isFile()) {
      return path;
    }
  }
  return null;
}

function resolveAsset(requestPath) {
  const normalizedPath = normalize(requestPath);

  if (normalizedPath === "/" || normalizedPath === "") {
    return join(distRoot, "index.html");
  }

  if (normalizedPath.startsWith("/audio/")) {
    const relativeAsset = normalizedPath.slice("/audio/".length);
    return existingFile(
      safeJoin(distRoot, normalizedPath),
      safeJoin(publicRoot, normalizedPath),
      join(sourceAudioRoot, relativeAsset),
    );
  }

  if (normalizedPath.startsWith("/data/")) {
    const distFile = safeJoin(distRoot, normalizedPath);
    const publicFile = safeJoin(publicRoot, normalizedPath);
    const sourceFile =
      normalizedPath === "/data/normalized_sections.json" ? sourceDataset : null;

    return existingFile(distFile, publicFile, sourceFile);
  }

  const distFile = safeJoin(distRoot, normalizedPath);
  return existingFile(distFile) || join(distRoot, "index.html");
}

buildApp();

http
  .createServer((request, response) => {
    const requestPath = request.url ? request.url.split("?")[0] : "/";
    const filePath = resolveAsset(requestPath);

    if (!filePath) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }

    const extension = extname(filePath);
    const contentType = mimeTypes[extension] || "application/octet-stream";

    response.writeHead(200, { "Content-Type": contentType });
    createReadStream(filePath).pipe(response);
  })
  .listen(port, () => {
    console.log(`MyIELTS preview: http://localhost:${port}`);
    console.log(`Audio source: ${sourceAudioRoot}`);
    console.log(`Dataset source: ${sourceDataset}`);
  });
