# Hexed

**Raise your coven.** A witchy board game for two to four players. Gather the elements, build cottages and towers, raise witches to hold off the Witch Finders, and draw tarot. First to thirteen points wins.

**Play it:** https://mwalton85.github.io/hexed/

Every game starts at the same round table. Tap a seat to choose who sits there: a computer coven, someone sharing your phone, or a friend on their own. Each computer coven can be an Apprentice, a Practitioner or a Priestess, from gentlest to fiercest. Once it's on your Home Screen, everything but friends' tables works with no signal.

## Put it on your phone

**iPhone:** open the link in Safari, tap Share, choose Add to Home Screen, then tap Add. If you can't see Share, tap the three dots by the address first.

**Android:** open the link in Chrome, tap the three dots, choose Add to Home screen, then Install.

Open Hexed from its new icon once while you're online. After that it plays anywhere.

## Play with friends

Tap Begin, then **Invite friends**, or tap the seat you'd like a friend to have. Your table gets a name, like Rowan 42. Send the invite and your friends take their seats. No one signs in: you each type a name, and your phone remembers your seat. Computer covens can take the others.

Got the app already? Open it, tap Join a friend's table and type the table's name.

## What's in here

| File | What it does |
|---|---|
| `index.html` | The page itself |
| `app.js`, `style.css` | What you see and touch |
| `engine.js` | The rules |
| `bot.js` | The computer covens. They're a small set of rules too, and they run on your phone |
| `art.js` | Every tile, piece, seal and tarot card, drawn in code |
| `fonts.css` | The lettering |
| `sw.js` | Keeps a copy on your phone, so it opens offline |
| `server/` | The small program that looks after friends' tables. It runs on Cloudflare |

## What's kept, and where

Games against the computer, and ones where you pass the phone round, stay on your phone.

A friends' table keeps the names people typed and the game itself. If you ask to be nudged when it's your turn, it also keeps the address your phone gives out for that. There are no accounts and nothing else is collected.

Tables clear themselves away: after a week if the game never began, 45 days after the last move of an unfinished game, and two weeks after a finished one.

## Fonts

IM Fell Great Primer by Igino Marini. Alegreya and Alegreya Sans by Juan Pablo del Peral and Huerta Tipográfica. All are used under the SIL Open Font License, which is in `FONT-LICENCE.txt`.
