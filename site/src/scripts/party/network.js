const local = !!document.querySelector("meta[name=lan]");
const prefix = "sid-party-v1-";
const options = {
  config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] },
};
function bind(connection) {
  const link = { send: (msg) => connection.send(msg) };
  connection.on("data", (msg) => link.receive?.(msg));
  connection.on("close", () => link.closeHandler?.());
  connection.on("error", () => link.closeHandler?.());
  return link;
}
export async function host(code, game, ready, failed) {
  if (local) {
    const socket = new WebSocket("ws://" + location.host + "/host/" + code);
    const clients = new Map();
    socket.onclose = failed;
    socket.onmessage = (e) => {
      const { ready: open, id, msg, left } = JSON.parse(e.data);
      if (open) return ready();
      if (left) {
        clients.get(id)?.closeHandler?.();
        clients.delete(id);
        return;
      }
      if (!clients.has(id)) {
        const link = {
          send: (msg) => socket.send(JSON.stringify({ id, msg })),
        };
        clients.set(id, link);
        game.connect(link);
      }
      clients.get(id).receive(msg);
    };
    return;
  }
  const { Peer } = await import("peerjs");
  const peer = new Peer(prefix + code, options);
  peer.on("open", ready);
  peer.on("connection", (conn) => game.connect(bind(conn)));
  peer.on("disconnected", () => {
    if (!peer.destroyed) peer.reconnect();
  });
  peer.on("error", (e) => {
    if (e.type !== "peer-unavailable" && e.type !== "webrtc") failed();
  });
}
export async function join(code, credentials, receive, failed) {
  if (local) {
    const socket = new WebSocket("ws://" + location.host + "/join/" + code);
    const send = (msg) => socket.send(JSON.stringify(msg));
    socket.onopen = () => send(credentials);
    socket.onmessage = (e) => receive(JSON.parse(e.data), send);
    socket.onclose = failed;
    return () => socket.close();
  }
  const { Peer } = await import("peerjs");
  const peer = new Peer(options);
  peer.on("open", () => {
    const conn = peer.connect(prefix + code, { reliable: true });
    const link = bind(conn);
    link.receive = (msg) => receive(msg, link.send);
    link.closeHandler = failed;
    conn.on("open", () => link.send(credentials));
  });
  peer.on("error", failed);
  return () => peer.destroy();
}
