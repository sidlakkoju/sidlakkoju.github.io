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
| `driving-15s` | A key or touch at least 15 seconds after a mode started in the browser game |
| `race-finish` | The player finished a race in the browser game |
| `exp-...` | A visitor in an experiment, see below |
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

## Experiments

An experiment shows visitors one of two versions, `a` (how it was) or `b`, at random. The browser keeps only the letter, in `localStorage` as `rr-exp-<name>`. Visitors we don't count are never in one and see `a`. Add `?exp=<name>-b` to an address to look at a version without being counted.

| Name | Where | a | b |
|---|---|---|---|
| `hero` | Landing page, first screen | The car alone. The name and Play appear after scrolling | The name, "Play in your browser" and Download at once |
| `start` | The game, first visit, not inside another app | The menu | A quick race, skipping the menu |

Each one sends these events, where `<v>` is the letter:

| Event | When |
|---|---|
| `exp-<name>-<v>` | The visitor was shown that version |
| `exp-<name>-<v>-play` | On the landing page, they clicked Play |
| `exp-<name>-<v>-race` | They started a race |
| `exp-<name>-<v>-drove` | They were still driving 15 seconds after they started. **This one decides** |

Race starts can't decide `start`, because in `b` the page starts the race itself.

### Read the results

With the API key above, in roadster-racing:

```sh
tools/experiments.py --start 2027-01-02
```

It prints each version's visitors and rates, and the chance that `b` is better. We have few visitors, so:

- Run one experiment per page, with two versions that differ a lot. Small changes never show up.
- Wait for 50 visitors in each version before reading anything into it. Going from 20% to 40% usually shows by 80 each. Going from 20% to 30% takes about 250 each.
- Look at 50, 100 and 200 visitors each, not every day. Checking all the time finds winners that aren't there.
- Above 95% or below 5%, keep the winner and delete the other version and its row here. Still unclear at 200 each: keep the simpler one.

### Add one

On a site page, call `audience.pick("<name>")` in an inline script in the `<head>`, and style or script the page by the letter it returns. `analytics.js` counts the rest. In the game, see `pr.quickStart` in `game/web/shell.html`. Add the name to `EXPERIMENTS` in `tools/experiments.py` and to the table above.
