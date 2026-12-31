# How the numbers work

This page explains the choices behind the tool. The code for each part is linked, so you can check it.

## 1. What you can use

You mark each place you keep money ([`standing.ts`](../src/mwm/engine/standing.ts), [`liquidity.ts`](../src/mwm/engine/liquidity.ts)):

| Mark | Meaning | Counted as money you can use today? |
|---|---|---|
| Free | You can take it all out and send it abroad | Yes |
| Local | You can spend it here, but not easily send it abroad | Yes, but not for investing abroad |
| Slow | It comes out bit by bit | No. If you give a monthly limit, it is counted as it arrives |
| Stuck | You see the balance but can't get the money | No |

The tool also gives a fragility score out of 100. It adds four risks, worth up to 25 points each: money you can't reach, money that can't leave the country, everything in one place, and a currency that has fallen sharply before. It uses only what you type.

## 2. Rainy-day money

The target is between 3 and 12 months of spending ([`policy.ts`](../src/mwm/engine/policy.ts)). It starts at 3 months and goes up with the fragility score and with an unsteady income. This comes before any investing.

## 3. The split between investments

The split follows fixed rules with round numbers. I did not let a formula choose it. A formula that looks for the "best" mix gives most of the money to whichever investment has the highest forecast, and forecasts disagree a lot. For shares in emerging markets, J.P. Morgan's 2026 edition says 7.8% a year, BlackRock says about 10.2%, and Vanguard said 3.7 to 5.7%.

The formula, called mean variance optimisation, is still in the code as a check ([`mvo.ts`](../src/mwm/engine/mvo.ts)). It is written from scratch with projected gradient descent and has limits: at most 35% in emerging markets, 20% in property, 15% in gold and 40% in inflation-linked bonds.

| | Cautious | Balanced | Growth |
|---|---|---|---|
| Yearly return if the last century repeats | 5.6% | 7.3% | 9.3% |
| Yearly return from J.P. Morgan's 2026 forecasts | 4.9% | 6.1% | 7.4% |
| How much it usually moves in a year | 5% | 10% | 16% |
| Part in shares and property | 25% | 60% | 96% |

These are the splits with no gold. The tool adds 3 to 10% gold when the fragility score is 10 or more.

Your level comes from four answers: when you need the money, what you would do in a 30% fall, how steady your income is, and how many months you already have ([`risk.ts`](../src/mwm/engine/risk.ts)). If you need the money within two years, the level is always Cautious. If you would sell in a crash, you can't be suggested Growth.

## 4. Earning more, or investing

At a 7% return, $1 more income a month is worth about the same as $171 invested, because 12 ÷ 0.07 is 171. So for someone with small savings and no steady income, the tool puts income first ([`humanCapital.ts`](../src/mwm/engine/humanCapital.ts)).

## 5. Bad times

The tool replays 2008, Covid and the 1970s on your split ([`stress.ts`](../src/mwm/engine/stress.ts)). It also plays your own jars month by month if your income stops, your currency falls or slow money freezes ([`breaksFirst.ts`](../src/mwm/engine/breaksFirst.ts)).

When I could not confirm a figure, the tool uses zero and says so. In the 2008 test this is the case for 3 of the 8 lines, so the result is less exact.

## Where the numbers come from

| What | Source | Date |
|---|---|---|
| Expected returns, risk, correlations | J.P. Morgan 2026 Long-Term Capital Market Assumptions, USD | 30 September 2025 |
| Comparison | [Vanguard Capital Markets Model](https://corporate.vanguard.com/content/corporatesite/us/en/corp/vemo/vemo-return-forecasts.html) | 31 October 2026 |
| Comparison | BlackRock Investment Institute capital market assumptions | 30 September 2026 |
| Long history | [UBS Global Investment Returns Yearbook 2026](https://www.ubs.com/content/dam/assets/wm/static/cio/documents/giry2026-summary-public.pdf) | 1900 to 2025 |
| Property history | [FTSE Nareit REITWatch](https://www.reit.com/sites/default/files/reitwatch/RW2607.pdf) | 1972 to June 2026 |
| Funds and their costs | The fund companies' own pages, except two from justETF | 22 October 2026 |
| Exchange rates | Central banks, listed one by one in [`fx.json`](../src/mwm/data/fx.json) | March to October 2026 |
| US prices since 2019 | US Bureau of Labor Statistics | October 2019 to July 2026 |

Every figure has its own link and date in [`src/mwm/data/`](../src/mwm/data/).

## What it does not do

- It does not fetch live prices or exchange rates.
- It does not cover every currency, and it gives only a note where the street rate differs from the official one.
- The funds are mostly Irish and US ones. Choices for people in the Gulf are thin.
- It does not save your plan. You can copy a link that holds your numbers.
