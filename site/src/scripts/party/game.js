export const colors = ["#202344", "#e33e44", "#394eea", "#169667"];
const clean = (value, size) =>
  typeof value === "string" ? value.trim().slice(0, size) : "";
const normalize = (s) => s.toLowerCase().replace(/\s+/g, " ");
function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
export class Game {
  players = [];
  phase = "lobby";
  scores = [0, 0];
  turn = 0;
  total = 0;
  segments = [];
  guesses = [];
  constructor(render) {
    this.render = render;
  }
  team(n) {
    return this.players.filter((p) => p.team === n);
  }
  ready() {
    return (
      [0, 1].every((n) => this.team(n).length >= 2) &&
      this.players.every((p) => p.word && p.link)
    );
  }
  state(player) {
    const { phase, scores, turn, total, deadline, guesses, result, drawer } =
      this;
    return {
      phase,
      scores,
      turn,
      total,
      remaining: phase === "play" ? deadline - Date.now() : 0,
      guesses,
      result,
      drawer: drawer?.name,
      players: this.players.map((p) => ({
        name: p.name,
        team: p.team,
        ready: !!p.word,
        online: !!p.link,
      })),
      me: player?.name,
      word:
        phase === "result" || (phase === "play" && player === drawer)
          ? this.answer
          : undefined,
    };
  }
  broadcast() {
    for (const p of this.players) p.link?.send(this.state(p));
    this.render(this.state());
  }
  connect(link) {
    let player;
    link.closeHandler = () => {
      if (player?.link !== link) return;
      player.link = null;
      this.broadcast();
    };
    link.receive = (m) => {
      if (!m || typeof m !== "object") return;
      if (!player) {
        const name = clean(m.name, 18);
        if (!name || typeof m.token !== "string" || !/^\w{32}$/.test(m.token))
          return;
        player = this.players.find((p) => p.token === m.token);
        if (!player) {
          if (this.phase !== "lobby")
            return link.send({ error: "This game has already started." });
          if (this.players.some((p) => normalize(p.name) === normalize(name)))
            return link.send({ error: "That name is taken. Try another." });
          player = {
            name,
            token: m.token,
            team: Number(this.team(0).length > this.team(1).length),
          };
          this.players.push(player);
        }
        player.link = link;
        this.broadcast();
        if (this.segments.length) link.send({ history: this.segments });
        return;
      }
      if (player.link !== link) return;
      if (this.phase === "lobby") {
        if (m.switch) {
          player.team = 1 - player.team;
          player.word = "";
        } else if (m.word) player.word = clean(m.word, 40);
        else return;
        this.broadcast();
      } else if (this.phase === "play" && player.team === this.turn % 2) {
        if (Date.now() >= this.deadline) return this.finish();
        if (player === this.drawer) {
          if (m.clear) this.segments = [];
          else if (
            Array.isArray(m.line) &&
            m.line.length === 5 &&
            m.line
              .slice(0, 4)
              .every((v) => Number.isFinite(v) && v >= 0 && v <= 1) &&
            Number.isInteger(m.line[4]) &&
            colors[m.line[4]] &&
            this.segments.length < 18000
          )
            this.segments.push(m.line);
          else return;
          const draw = m.clear ? { clear: true } : { line: m.line };
          for (const p of this.players) if (p !== player) p.link?.send(draw);
          this.render(draw);
        } else {
          const guess = clean(m.guess, 40);
          if (!guess) return;
          if (normalize(guess) === normalize(this.answer))
            return this.finish(player);
          this.guesses = [
            player.name + " guessed “" + guess + "”",
            ...this.guesses,
          ].slice(0, 3);
          this.broadcast();
        }
      }
    };
  }
  start() {
    if (this.phase !== "lobby" || !this.ready()) return;
    this.words = [0, 1].map((n) =>
      shuffle(this.team(1 - n).map((p) => p.word)),
    );
    this.drawers = [0, 1].map((n) => this.team(n));
    this.total = 2 * Math.min(...this.words.map((w) => w.length));
    for (const team of this.drawers)
      if (team.length > this.total / 2) shuffle(team);
    this.play();
  }
  play() {
    const n = this.turn % 2;
    const index = Math.floor(this.turn / 2);
    this.drawer = this.drawers[n][index];
    this.answer = this.words[n][index];
    this.segments = [];
    this.guesses = [];
    this.phase = "play";
    this.deadline = Date.now() + 60000;
    this.timer = setTimeout(() => this.finish(), 60000);
    this.broadcast();
  }
  finish(winner) {
    if (this.phase !== "play") return;
    clearTimeout(this.timer);
    if (winner) this.scores[this.turn % 2]++;
    this.result = winner ? winner.name + " got it!" : "No point this turn";
    this.phase = "result";
    this.broadcast();
  }
  next() {
    if (this.phase !== "result") return;
    if (this.turn + 1 < this.total) {
      this.turn++;
      this.play();
      return;
    }
    this.reset();
  }
  reset() {
    clearTimeout(this.timer);
    this.phase = "lobby";
    this.turn = this.total = 0;
    this.scores = [0, 0];
    this.drawer = null;
    this.segments = [];
    this.guesses = [];
    this.players = this.players.filter((p) => p.link);
    for (const p of this.players) p.word = "";
    this.broadcast();
  }
}
