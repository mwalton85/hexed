# The tables

When friends play on their own phones, something has to sit in the middle: keep the game, deal each phone only the cards it may see, and check that every move is allowed. This is that. It runs on Cloudflare's free plan.

| File | What it does |
|---|---|
| `src/worker.js` | The front door. It opens tables, and sends each phone to the right one |
| `src/table.js` | One table: the game, the seats, the computer covens and the nudges |
| `src/rules.js` | What each phone may see, and which moves it may send |
| `src/push.js`, `src/keeper.js` | Nudges to phones that have Hexed closed, and the key they're signed with |
| `src/names.js` | Table names, like Rowan 42 |

The rules and the computer covens are the game's own files, `../engine.js` and `../bot.js`, so the tables always play by the same rules as the phone.

## Put it on your own Cloudflare account

In this folder, run `npx wrangler deploy`. Then give the page the address it prints: it goes in `index.html`, as `tables: 'https://…'`. If the game lives somewhere other than the address in `wrangler.jsonc`, change it there first.

There are no passwords or keys to set. The tables make their own signing key the first time they need one.
