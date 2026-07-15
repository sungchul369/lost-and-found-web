// tools/serve.js — 빌드 도구 없는 zero-dependency 정적 서버.
// 실행: node tools/serve.js  →  http://localhost:8080
// 같은 와이파이의 폰에서도 http://<이-PC의-IP>:8080 으로 접속해 테스트 가능.
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const PORT = 8080;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml"
};

http.createServer(function (req, res) {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.join(root, urlPath);
  if (!filePath.startsWith(root)) { res.writeHead(403); res.end("Forbidden"); return; }
  fs.readFile(filePath, function (err, data) {
    if (err) { res.writeHead(404); res.end("Not found"); return; }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
    res.end(data);
  });
}).listen(PORT, "0.0.0.0", function () {
  console.log("서버 실행: http://localhost:" + PORT);
  console.log("폰에서 접속: http://<이-PC의-IP>:" + PORT + " (같은 와이파이)");
});
