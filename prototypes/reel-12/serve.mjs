// Build only this prototype, then serve the in-memory output on loopback.
import { createServer } from "node:http";
import { build } from "vite";

const result = await build({
  root: import.meta.dirname,
  configFile: false,
  envDir: false,
  publicDir: false,
  build: { write: false, emptyOutDir: false },
});

const contentTypes = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript" };
const files = new Map(result.output.map((file) => ["/" + file.fileName, file]));

createServer((request, response) => {
  const path = request.url.split("?")[0];
  const file = files.get(path === "/" ? "/index.html" : path);
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    "Content-Type": contentTypes[file.fileName.split(".").pop()],
    "Cache-Control": "no-store",
  });
  response.end(file.type === "chunk" ? file.code : file.source);
}).listen(5512, "127.0.0.1", () => console.log("Reel 12  http://127.0.0.1:5512/"));
