# opening bell. market server

The class stock market behind `grant-desk.com/market` (students) and `grant-desk.com/market/teacher/` (teachers). The pages are plain files in `public/market/` and publish with the rest of the site. This server holds the accounts and fills the trades. It has no npm dependencies and uses Node's built in SQLite, so Node 22.5 or newer is required.

## What it stores

One SQLite file. Teachers sign in with an email and a password (scrypt hashed). A class has a five letter join code and settings. A student row holds the name the teacher typed, a PIN that only works in that class, cash, holdings, orders with the reason the student wrote, cash changes the teacher made and one value snapshot a day. Sessions are stored as SHA-256 hashes of the token. Nothing is sent to any other service except the symbol lookups below.

## Prices

The server asks for prices itself, so a student's browser never talks to a data company. Stocks and funds come from Yahoo Finance's chart endpoint. Coins come from the same source with Coinbase's public spot price as the fallback, and stocks fall back to Stooq. Prices are cached and refreshed about once a minute for symbols someone holds, has an order on or looked at in the last ten minutes, and every ten minutes for the rest of the list. Every fill uses the server's own cached price, never a number from the browser.

A market order placed while the stock market is closed waits and fills at the first fresh price after the next open. The server knows New York Stock Exchange holidays and early closes through 2028. Stock splits are checked once a day and adjust shares and cost so a split never changes an account's value.

## Where it runs

grant-server, port 4310 on 127.0.0.1 (claim 4300 to 4319 in `/srv/PORTS.md`). Caddy sends `grant-desk.com/market-api/*` to it, so no DNS record is needed.

| Path on the server | What it is |
|---|---|
| `/srv/market/app` | the `.mjs` files and `package.json` from this folder |
| `/srv/market/data/market.db` | the database, owned by the `market` user |
| `/srv/market/market.env` | `TEACHER_SIGNUP_CODE=...`, mode 600 |
| `/etc/systemd/system/market.service` | `market.service` from this folder |
| grant-desk.com site block in Caddy | the `handle` block in `market.caddy` |

## First deploy

```sh
sudo useradd --system --home /srv/market --shell /usr/sbin/nologin market
sudo mkdir -p /srv/market/app /srv/market/data
sudo cp services/market/*.mjs services/market/package.json /srv/market/app/
echo "TEACHER_SIGNUP_CODE=$(openssl rand -hex 6)" | sudo tee /srv/market/market.env >/dev/null
sudo chmod 600 /srv/market/market.env
sudo chown -R market:market /srv/market
sudo cp services/market/market.service /etc/systemd/system/market.service
sudo systemctl daemon-reload && sudo systemctl enable --now market
curl -s http://127.0.0.1:4310/market-api/health
```

Paste the `handle /market-api/*` block from `market.caddy` into the grant-desk.com site block, above the file server, then `sudo systemctl reload caddy`. Check `https://grant-desk.com/market-api/health` shows `"ok":true` with a recent price time. Add a line to `/srv/LOG.md` and back up `/srv/market/data` with the other server data.

## Updates

Copy the `.mjs` files to `/srv/market/app` and run `sudo systemctl restart market`. Students stay signed in through a restart because sessions are in the database.

## Teacher accounts

`TEACHER_SIGNUP=code` means a new teacher account needs the code in `market.env`. Set it to `open` to let anyone make one, or `closed` once every teacher has an account.

## Test

`npm test` here runs the engine and API checks on a private database with practice prices and a test clock. `npm run market:browser` from the repository root drives every teacher and student screen in Chromium against the same practice server. `npm run dev` here serves the pages and the API together at `http://127.0.0.1:4310/market/` with practice prices.

## The Lesson Press copy

The same server runs a second time for other teachers as Opening Bell on thelessonpress.com. It is its own instance with its own database, so grant-desk.com classes and store classes never mix.

| | grant-desk.com | thelessonpress.com |
|---|---|---|
| Service | `market.service`, port 4310 | `lpmarket.service`, port 4311 |
| Data | `/srv/market/data/market.db` | `/srv/lpmarket/data/market.db` |
| Teacher sign in | email and password, with a sign up code | the teacher's Lesson Press store account (`TEACHER_SIGNUP=account`) |
| Pages | `public/market/` | `public/trade/` in the thelessonpress repo |
| API path | `/market-api/*` | `/api/account/stock-market/*`, which Caddy rewrites to `/market-api/*` |

With `TEACHER_SIGNUP=account` the teacher page signs in to the store's account server, then calls `POST /market-api/teacher/account`. The browser sends the store's `cca_s` cookie with that call, and this server asks `ACCOUNTS_API/me` whose it is. It keeps only the email and the name. Password sign up, sign in and password changes are refused in this mode.

The store pages are the same scripts and styles with two different page shells in `lessonpress/`. After changing anything in `public/market/assets/` or `lessonpress/`, write the store copy and commit it in the thelessonpress repo:

```sh
node scripts/export-market-lessonpress.mjs ../thelessonpress/public/trade
```

`npm run market:browser:lp` serves that exported copy behind a front door that routes paths the way the store's Caddy does, with a stand in account server, and walks a teacher through a free account, a class and a student trade.
