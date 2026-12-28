# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## Party games

Visit `/party-games/` on the site. Choose **Host a game** on a shared screen and leave that tab open. Each player scans the QR code on their phone or chooses **Participant** and enters the room code. Use at least two players per team. Everyone submits one word. Teams alternate 60-second turns, with one point for a correct guess. With uneven teams, both teams get as many turns as the smaller team has players.

The static page uses PeerJS Cloud for introductions and a Google STUN server for WebRTC connectivity. Game data travels directly between browsers. This requires internet for setup and does not enforce LAN membership. Anyone with the code can join an open lobby. Closing or refreshing the host tab ends the game.

### Local Wi-Fi mode

From the site directory with Node 22.12 or later, install dependencies with `npm ci`, then run `npm run party`. Open the printed URL on the host. To select a specific network interface, set `PARTY_IP` to the laptop’s LAN IPv4 address. The default port is 8787 and can be changed with `PORT`.

This mode serves the built page locally and forwards game messages via WebSockets. It works offline after setup. Use a trusted Wi-Fi network that allows device-to-device traffic. Local HTTP traffic is unencrypted. Stop the server with Ctrl+C.

Run `node --test scripts/party.test.mjs` to check game rules.
