import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { WebSocketServer } from "ws";

const addresses = Object.values(networkInterfaces())
  .flat()
  .filter(
    (a) =>
      a.family === "IPv4" &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
  )
  .map((a) => a.address);
const ip = process.env.PARTY_IP || addresses[0];
if (!ip) throw Error("Connect to a LAN or set PARTY_IP");
const port = Number(process.env.PORT || 8787);
const server = createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/" || path === "/party-games") {
    res.writeHead(302, { Location: "/party-games/" });
    return res.end();
  }
  try {
    if (path === "/party-games/") {
      const page = await readFile("dist/party-games/index.html", "utf8");
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end(
        page.replace("</head>", '<meta name="lan" content="true"></head>'),
      );
    }
    if (/^\/_astro\/[\w.-]+\.(js|woff2|css)$/.test(path)) {
      const file = await readFile("dist" + path);
      res.setHeader(
        "Content-Type",
        { js: "text/javascript", css: "text/css", woff2: "font/woff2" }[
          path.split(".").pop()
        ],
      );
      return res.end(file);
    }
  } catch {}
  res.writeHead(404).end();
});
const rooms = new Map();
const ws = new WebSocketServer({ server, maxPayload: 1024 * 1024 });
ws.on("connection", (socket, req) => {
  socket.on("error", () => socket.terminate());
  const [, role, code] = req.url.split("/");
  if (
    req.headers.origin !== "http://" + ip + ":" + port ||
    !/^[A-Z2-9]{6}$/.test(code)
  )
    return socket.close();
  if (role === "host" && !rooms.has(code)) {
    const players = new Map();
    rooms.set(code, { socket, players });
    socket.on("message", (data) => {
      try {
        const { id, msg } = JSON.parse(data);
        players.get(id)?.send(JSON.stringify(msg));
      } catch {}
    });
    socket.on("close", () => {
      rooms.delete(code);
      for (const player of players.values()) player.close();
    });
    socket.send('{"ready":true}');
  } else if (role === "join" && rooms.has(code)) {
    const { socket: host, players } = rooms.get(code);
    const id = crypto.randomUUID();
    players.set(id, socket);
    socket.on("message", (data) => {
      try {
        host.send(JSON.stringify({ id, msg: JSON.parse(data) }));
      } catch {}
    });
    socket.on("close", () => {
      players.delete(id);
      host.send(JSON.stringify({ id, left: true }));
    });
  } else socket.close();
});
server.listen(port, ip, () =>
  console.log("Party games at http://" + ip + ":" + port + "/party-games/"),
);
