import { Game, colors } from "./game.js";
import { host, join } from "./network.js";

const $ = (s) => document.querySelector(s);
const view = $("#game");
const alert = $("[role=alert]");
const teams = ["Coral", "Mint"];
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const random = (n) =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(n)),
    (v) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v % 32],
  ).join("");
const lan = !!$("meta[name=lan]");
if (lan) {
  $("nav a").hidden = true;
  $(".note").textContent =
    "One shared screen and a phone for each player. Connect everyone to the same Wi-Fi.";
}
const savedCode = location.hash.slice(1).toUpperCase();
let game,
  code,
  qr,
  send,
  current,
  ticker,
  attempt = 0;
function enter() {
  $("#library").hidden = true;
  $("#home").hidden = false;
  view.hidden = false;
  alert.textContent = "";
}
$("#host").onclick = async () => {
  enter();
  code = random(6);
  game = new Game(render);
  view.innerHTML = "<p>Opening the room…</p>";
  const failed = () => {
    clearTimeout(timeout);
    if (!current) view.innerHTML = "<h3>Couldn’t open the room</h3>";
    alert.textContent = "Check your connection and reopen the game library.";
  };
  const timeout = setTimeout(failed, 15000);
  try {
    const { default: QRCode } = await import("qrcode");
    qr = await QRCode.toDataURL(location.origin + "/party-games/#" + code, {
      width: 420,
      margin: 4,
    });
  } catch {
    return failed();
  }
  host(
    code,
    game,
    () => {
      clearTimeout(timeout);
      alert.textContent = "";
      game.broadcast();
    },
    failed,
  ).catch(failed);
  window.onbeforeunload = (e) => {
    if (game.players.length) e.preventDefault();
  };
};
function participant() {
  enter();
  view.innerHTML = `<div class="panel"><h2>Join Pictionary</h2><p>Scan the host’s QR code or enter the room code.</p>
 <form style="flex-direction:column"><input aria-label="Room code" placeholder="Room code" required maxlength="6" pattern="[a-zA-Z2-9]{6}" value="${esc(savedCode)}" autocapitalize="characters">
 <input aria-label="Your name" placeholder="Your name" maxlength="18" required autocomplete="nickname"><button>Join game</button></form></div>`;
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const [room, user, button] = e.target.elements;
    code = room.value.toUpperCase();
    const name = user.value.trim();
    if (!name) return;
    const token = (sessionStorage["party-" + code] ||= random(32));
    history.replaceState(null, "", "#" + code);
    button.disabled = true;
    button.textContent = "Connecting…";
    alert.textContent = "";
    const id = ++attempt;
    let cancel;
    const fail = (message) => {
      if (id !== attempt) return;
      attempt++;
      clearTimeout(timeout);
      cancel?.();
      alert.textContent =
        typeof message === "string"
          ? message
          : "Can’t reach the host. Check the code and Wi-Fi. If that fails, try hosting in Chrome.";
      if (current) {
        clearInterval(ticker);
        view.innerHTML =
          '<p>Disconnected. Rejoin with the same name.</p><button id="reload">Rejoin</button>';
        $("#reload").onclick = () => location.reload();
      }
      button.disabled = false;
      button.textContent = "Join game";
    };
    const timeout = setTimeout(fail, 15000);
    try {
      cancel = await join(
        code,
        { name, token },
        (m, write) => {
          if (id !== attempt) return;
          clearTimeout(timeout);
          if (m.error) return fail(m.error);
          send = write;
          render(m);
        },
        fail,
      );
    } catch {
      fail();
    }
  };
}
$("#join").onclick = participant;
if (/^[A-Z2-9]{6}$/.test(savedCode)) participant();

function roster(s) {
  return teams
    .map(
      (team, n) =>
        `<div class="team ${n ? "b" : ""}"><h3>${team}</h3>${
          s.players
            .filter((p) => p.team === n)
            .map(
              (p) =>
                `<div>${esc(p.name)}${p.name === s.me ? " (you)" : ""} · ${!p.online ? "Offline" : p.ready ? "Ready" : "Writing…"}</div>`,
            )
            .join("") || "Waiting for players"
        }</div>`,
    )
    .join("");
}
function lobby(s) {
  if (game) {
    const off = s.players.some((p) => !p.online);
    const waiting = [0, 1].some((n) => game.team(n).length < 2)
      ? "Each team needs at least two players."
      : off
        ? "Remove offline players or wait for them to rejoin."
        : !game.ready()
          ? "Waiting for everyone to submit a word."
          : "Everyone’s ready! Keep this tab open throughout the game.";
    view.innerHTML = `<h2>Join Pictionary</h2><div class="split"><div class="panel"><h3>Scan on the same Wi-Fi</h3><img alt="Join room ${code}" src="${qr}"><h3>${code}</h3></div>
 <div>${roster(s)}<p>${waiting}</p>
 <button id="start" ${game.ready() ? "" : "disabled"}>Start game</button> ${off ? '<button class="plain" id="remove">Remove offline players</button>' : ""}</div></div>`;
    $("#start").onclick = () => game.start();
    if (off)
      $("#remove").onclick = () => {
        game.players = game.players.filter((p) => p.link);
        game.broadcast();
      };
  } else {
    const me = s.players.find((p) => p.name === s.me);
    if (
      current?.phase === "lobby" &&
      $("#word") &&
      !me.ready &&
      current.players.find((p) => p.name === s.me)?.team === me.team
    ) {
      $("#teams").innerHTML = roster(s);
      return;
    }
    view.innerHTML = `<div class="panel"><h3>You’re on team ${teams[me.team]}</h3>
 ${me.ready ? "<p>Word submitted! Waiting for the host.</p>" : `<p>Give team ${teams[1 - me.team]} something to draw.</p><form><input id="word" maxlength="40" required placeholder="Secret word" aria-label="Secret word"><button>Submit</button></form>`}
 <button class="plain" id="switch">Switch teams${me.ready ? " & clear word" : ""}</button></div><div id="teams">${roster(s)}</div>`;
    $("#switch").onclick = () => send({ switch: true });
    if (!me.ready)
      $("form").onsubmit = (e) => {
        e.preventDefault();
        send({ word: $("#word").value });
      };
  }
}
function ink(m) {
  const canvas = $("canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (m.clear) return ctx.clearRect(0, 0, 800, 600);
  for (const [x, y, u, v, c] of m.history || [m.line]) {
    ctx.strokeStyle = colors[c];
    ctx.lineCap = "round";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x * 800, y * 600);
    ctx.lineTo(u * 800, v * 600);
    ctx.stroke();
  }
}
function drawing() {
  const canvas = $("canvas");
  let color = 0,
    last,
    pointer,
    rect;
  const point = (e) => [
    Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
    Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
  ];
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    rect = canvas.getBoundingClientRect();
    last = point(e);
    canvas.onpointermove(e);
  };
  canvas.onpointermove = (e) => {
    if (pointer !== e.pointerId) return;
    const next = point(e);
    const m = { line: [...last, ...next, color] };
    ink(m);
    send(m);
    last = next;
  };
  canvas.onlostpointercapture = () => (pointer = null);
  document.querySelectorAll("[data-color]").forEach(
    (b, i) =>
      (b.onclick = () => {
        $("[aria-pressed=true]").ariaPressed = "false";
        b.ariaPressed = "true";
        color = i;
      }),
  );
  $("#clear").onclick = () => {
    ink({ clear: true });
    send({ clear: true });
  };
}
function play(s) {
  const drawingNow = !game && s.me === s.drawer;
  const guessing =
    s.players.some((p) => p.name === s.me && p.team === s.turn % 2) &&
    !drawingNow;
  if (current?.phase !== "play" || current.turn !== s.turn) {
    view.innerHTML = `<div class="line"><span>Coral ${s.scores[0]} · Mint ${s.scores[1]}</span><span>Turn ${s.turn + 1}/${s.total}</span><span id="time"></span></div>
 <h3>${drawingNow ? "Draw “" + esc(s.word) + "”" : esc(s.drawer) + " draws for " + teams[s.turn % 2]}</h3>
 <canvas class="${drawingNow ? "draw" : ""}" width="800" height="600"></canvas>
 ${drawingNow ? `<div class="tools">${colors.map((c, i) => `<button data-color aria-label="${["Ink", "Red", "Blue", "Green"][i]}" aria-pressed="${!i}" style="background:${c}"></button>`).join("")}<button id="clear" class="plain">Clear</button></div>` : guessing ? '<form><input maxlength="40" placeholder="Your guess" aria-label="Your guess" required autocomplete="off"><button>Guess</button></form>' : game ? '<button class="plain" id="skip">End turn</button>' : "<p>Watch the other team draw.</p>"}
 <p id="guesses"></p>`;
    const deadline = Date.now() + s.remaining;
    const tick = () =>
      ($("#time").textContent =
        Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) + "s");
    tick();
    ticker = setInterval(tick, 250);
    if (drawingNow) drawing();
    if (guessing)
      $("form").onsubmit = (e) => {
        e.preventDefault();
        const input = $("input");
        send({ guess: input.value });
        input.value = "";
        input.focus();
      };
    if (game) $("#skip").onclick = () => game.finish();
  }
  const absent = s.players.filter((p) => !p.online).map((p) => p.name);
  $("#guesses").textContent = [
    ...s.guesses,
    ...(absent.length ? ["Offline: " + absent.join(", ")] : []),
  ].join(" · ");
}
function result(s) {
  const [a, b] = s.scores;
  const done = s.turn + 1 === s.total;
  const outcome = a === b ? "It’s a tie!" : teams[Number(b > a)] + " wins!";
  view.innerHTML = `<div class="panel"><h2>${done ? outcome : esc(s.result)}</h2><p>${done ? esc(s.result) + ". " : ""}The word was “${esc(s.word)}”.</p><h3>Coral ${a} · Mint ${b}</h3><p>${game ? `<button id="next">${done ? "Play again" : "Next turn"}</button>` : "Waiting for the host…"}</p></div>`;
  if (game) $("#next").onclick = () => game.next();
}
function render(s) {
  if (!s || typeof s !== "object") return;
  if (!s.phase) return ink(s);
  if (
    !Array.isArray(s.scores) ||
    !s.scores.every(Number.isInteger) ||
    !Number.isInteger(s.turn) ||
    !Number.isInteger(s.total)
  )
    return;
  if (s.phase !== "play") clearInterval(ticker);
  if (s.phase === "lobby") lobby(s);
  if (s.phase === "play") play(s);
  if (s.phase === "result") result(s);
  current = s;
}
