# Mini Wealth Manager

**Your balance is not always money you can use.** This tool shows how much of your savings you can really take out, how many months it would last, and what to do first.

[Use it](https://samirkassir.me/wealth) · [How the numbers work](docs/method.md) · [MIT licence](LICENSE)

![The tool showing that a person with $7,000 can really use $980 of it](docs/images/screen.png)

I built it because most money tools treat cash in the bank as the safe part. In Lebanon, that stopped being true in 2019. Two people with the same $7,000 can be in very different situations, so the first question here is not how much you have. It is how much of it you can move.

## What it does

1. **You add your money**, one jar for each place, and mark each jar Free, Local, Slow or Stuck.
2. **It works out what you can use** and how many months of spending that covers.
3. **It gives you an order of steps**: income first, then rainy-day money, then investing.
4. **It tests bad times**: 2008, Covid, the 1970s, a bank freeze, or your income stopping.

Everything runs in your browser. There is no account and no server, and your numbers are not sent anywhere.

The page on my website has a newer, illustrated design. The calculations and data here were matched to it on 31 December 2026.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/samirwkassir-netizen/mini-wealth-manager
cd mini-wealth-manager
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Runs the unit tests |
| `npm run lint` | Checks the code for common mistakes |
| `npm run build` | Checks the types and builds the site into `dist/` |

All three also run on GitHub after every push.

## How the code is organised

```
src/mwm/engine/   the calculations. Plain functions, no React
src/mwm/data/     returns, funds, exchange rates and past crises, as JSON with sources and dates
src/mwm/app/      the screen, built with React
src/art/          the jar drawings and icons
docs/method.md    the method, its sources and its limits
```

The screen calls one function, `analyse(state)` in [`engine/index.ts`](src/mwm/engine/index.ts). It takes what you typed and returns every number on the page. Because the engine does not know about the screen, the tests can check the calculations directly.

## Limits

This is a tool for learning. It is not investment or tax advice. The prices, rates and forecasts are copied from published sources on the dates shown and do not update by themselves.

If you find a wrong number, please [open an issue](https://github.com/samirwkassir-netizen/mini-wealth-manager/issues).

Built by [Samir Kassir](https://samirkassir.me) with Claude Code.
