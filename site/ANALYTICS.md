# Analytics

The site and the browser version of Roadster Racing count visits with GoatCounter: <https://sidlakkoju.goatcounter.com>. It sets no cookies and doesn't store IP addresses. The iOS, Mac, Windows and Linux apps send nothing. Keep it that way: the iOS apps' App Store privacy label is "Data Not Collected".

The site's code is `src/scripts/analytics.js`, loaded on every page by `BaseLayout.astro`. The game's is in `game/web/shell.html` in [roadster-racing](https://github.com/sidlakkoju/roadster-racing). Both post to GoatCounter's `/count` directly instead of loading its `count.js`, which would add a third-party script.

## Leave out internal visits

Never open the published site in a browser that counts while testing. Test a local build: only `sidlakkoju.github.io` counts. The site (`src/scripts/audience.js`) and the game (`game/web/shell.html`) both skip every page view, event and experiment when any of these is true. Keep the two lists the same.

- The address has `?nogc=1`. This also sets `localStorage.skipgc` to `t`, so that browser is never counted again, on the site or in the game.
- `localStorage.skipgc` is `t`. Open <https://sidlakkoju.github.io/#toggle-goatcounter> to switch it on or off. A message confirms it.
- `navigator.webdriver` is true, or the user agent names a headless browser, test tool or bot.
- The address has `?exp=`, which previews an experiment.
- The visitor sends Do Not Track.

Apps' own browsers, such as Instagram's, keep separate storage from Safari and may clear it, so use `?nogc=1` on every visit there. Clearing site data, private windows and home screen apps also start fresh. Your home IP address belongs in GoatCounter under **Settings, Tracking, Ignore IPs** too.

## What is counted

Every page counts a view under its path. GoatCounter drops the final slash, so look for `/fleety` and `/roadster-racing/play`. The exceptions are the `/phone-racer/` redirect, whose destination counts instead, and the Photos Swipe demo embedded in `/photos-swipe/`.

Each event is sent at most once per page load. GoatCounter then counts a repeat from the same visitor once per 8 hours, so read the numbers as people, not clicks.

| Event | When |
|---|---|
| `download-roadster-mac`, `-windows`, `-linux` | Roadster Racing download clicked, installer or ZIP |
| `download-fleety-mac`, `-deb`, `-rpm`, `-arch`, `-appimage` | Fleety download clicked |
| `install-photos-swipe` | Photos Swipe script opened, not just the install guide |
| `testflight-roadster`, `testflight-controller`, `testflight-fleety` | TestFlight link clicked |
| `appstore-<app>` | App Store link clicked. `<app>` comes from the link, such as `appstore-userscripts` |
| `releases-roadster`, `releases-fleety` | GitHub release page opened |
| `play-online-click` | "Play on the web" clicked |
| `outbound-instagram`, `-youtube`, `-github`, `-linkedin`, `-x` | Link to that site clicked |
| `outbound-<host>` | Any other external link clicked |
| `inapp-browser` | The browser game opened inside another app, such as Instagram |
| `engine-loaded` | The browser game finished downloading |
| `play-online-start` | The browser game loaded and shows the garage, or is starting a race |
| `quit-downloading`, `quit-building` | The visitor left during that part of loading |
| `play-online-failed` | The browser game couldn't start |
| `race-start`, `hotlap-start`, `free-start`, `topspeed-start` | That mode started in the browser game |
| `tilt-granted`, `-denied`, `-silent`, `-timeout` | How asking for tilt steering went |
| `steer-tilt`, `steer-thumbs`, `sideways-play` | How a phone was steered and held when a mode started |
| `race-finish` | The player finished a race in the browser game |
| `pair-phone` | A phone connected to the browser game |
| `played-5min`, `played-15min`, `played-30min` | Time with the browser game open |

A new external link needs no code. Give a new download or TestFlight link its own name in `analytics.js`, and update `scripts/analytics.test.mjs`.

The funnel, in order: `/roadster-racing`, `play-online-click`, `/roadster-racing/play`, `engine-loaded`, `play-online-start`, `race-start`, `race-finish`.

## Read the numbers

The dashboard shows everything. For the API, create a key under your username, **API**, with only "Read statistics":

```sh
api=https://sidlakkoju.goatcounter.com/api/v0
auth="Authorization: Bearer $GOATCOUNTER_TOKEN"

# Every page and event, most visited first
curl -sH "$auth" "$api/stats/hits?start=2026-12-01T00:00:00Z&limit=100" | jq -r '.hits[] | "\(.count)\t\(.path)"'

# One event
curl -sH "$auth" "$api/stats/hits?path_by_name=true&include_paths=race-start" | jq '.hits[0].count'

# Totals: everything, and events only
curl -sH "$auth" "$api/stats/total" | jq '{total, total_events}'

# Referring sites. Also browsers, systems, locations, sizes, campaigns
curl -sH "$auth" "$api/stats/toprefs" | jq .stats
```

Without `start` and `end`, results cover the last 7 days. The limit is 4 requests a second. GoatCounter can answer a key's first request of the day with `not found`: send it again.

GitHub counts the actual file downloads. `tools/stats.sh` in roadster-racing prints those next to these numbers.

To track a post, link to a page with `?utm_source=youtube&utm_campaign=trailer`.
