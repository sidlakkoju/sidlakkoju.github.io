import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/scripts/party/game.js";

function setup(t) {
  const game = new Game(() => {});
  t.after(() => game.reset());
  const links = ["A", "B", "C", "D"].map((name) => {
    const link = {
      send(m) {
        this.last = m;
      },
    };
    game.connect(link);
    link.receive({ name, token: name.repeat(32) });
    link.receive({ word: name + "cat" });
    return link;
  });
  return { game, links };
}

test("teams must have two connected players and a hidden word from everyone", (t) => {
  const { game, links } = setup(t);
  assert.equal(game.ready(), true);
  links[1].receive({ switch: true });
  assert.equal(game.ready(), false);
  links[1].receive({ switch: true });
  assert.equal(game.ready(), false);
  links[1].receive({ word: "lantern" });
  assert.equal(game.ready(), true);
  links[2].closeHandler();
  game.start();
  assert.equal(game.phase, "lobby");
});

test("only the drawer sees the prompt and only a teammate can score", (t) => {
  const { game, links } = setup(t);
  game.start();
  const used = new Set();
  for (let i = 0; i < 4; i++) {
    const word = links[i].last.word;
    assert.ok((i % 2 ? ["Acat", "Ccat"] : ["Bcat", "Dcat"]).includes(word));
    used.add(word);
    assert.equal(game.state().word, undefined);
    for (const link of links.filter((l) => l !== links[i]))
      assert.equal(link.last.word, undefined);
    links[i].receive({ guess: word });
    links[(i + 1) % 4].receive({ guess: word });
    assert.equal(game.phase, "play");
    links[(i + 2) % 4].receive({ guess: " " + word.toUpperCase() });
    assert.equal(game.phase, "result");
    game.next();
  }
  assert.equal(used.size, 4);
  assert.equal(game.phase, "lobby");
  assert.equal(game.ready(), false);
});

test("drawing permissions, reconnection, erasing and late guesses", (t) => {
  const { game, links } = setup(t);
  game.start();
  const line = [0, 0, 0.1, 0.1, 2];
  links[1].receive({ line });
  links[0].receive({ line: [-1, 0, 0, 0, 0] });
  assert.deepEqual(game.segments, []);
  links[0].receive({ line });
  assert.deepEqual(links[1].last, { line });
  links[2].closeHandler();
  const replacement = {
    send(m) {
      this.last = m;
    },
  };
  game.connect(replacement);
  replacement.receive({ name: "C", token: "C".repeat(32) });
  assert.deepEqual(replacement.last, { history: [line] });
  links[0].receive({ clear: true });
  assert.deepEqual(game.segments, []);
  game.deadline = Date.now() - 1;
  replacement.receive({ guess: game.answer });
  assert.equal(game.phase, "result");
  assert.deepEqual(game.scores, [0, 0]);
});
