import type { Account, AppState, FlowResult, HumanCapital, Standing, Tiering } from './types'
import { fmtUsd, toUsd } from './fx'

export interface Action {
  id: string
  order: number
  title: string
  body: string
  tag: 'before markets' | 'first' | 'then' | 'ongoing'
}

/**
 * The ordered list. Two people with the same amount of money get different
 * first moves here, which is the whole argument of this project: the answer
 * depends on which system holds your money, not only on how much of it there is.
 */
export function firstMoves(
  state: AppState,
  standing: Standing,
  flow: FlowResult,
  tiering: Tiering,
  human: HumanCapital,
): Action[] {
  const out: Action[] = []
  let n = 0
  const push = (a: Omit<Action, 'order'>) => out.push({ ...a, order: ++n })

  const hasBrokerage =
    state.accounts.some((a: Account) => a.type === 'brokerage' && a.amount > 0) ||
    state.profile.brokerAccess === 'have'
  const noBrokerRoute = state.profile.brokerAccess === 'no'

  if (flow.surplusUsd < 0 && flow.incomeUsd > 0) {
    push({
      id: 'deficit',
      tag: 'before markets',
      title: `Close the gap of ${fmtUsd(Math.abs(flow.surplusUsd))} a month`,
      body: 'You spend more than you get, so your savings shrink every month. Spend less, earn more, or do a bit of both. Do this before anything else on this page.',
    })
  } else if (flow.incomeUsd <= 0 && flow.spendUsd > 0) {
    push({
      id: 'deficit',
      tag: 'before markets',
      title: 'Find a way to get money coming in',
      body: `You live on your savings now, and you use up ${fmtUsd(flow.spendUsd)} a month. That is fine for a while. Know the month it runs out, and plan to earn before then.`,
    })
  }

  if (standing.restrictedUsd > 0) {
    push({
      id: 'restricted',
      tag: 'before markets',
      title: 'Do not count your Stuck money',
      body: `You have ${fmtUsd(standing.totalUsd)}, but you can only use ${fmtUsd(standing.accessibleTodayUsd)} of it today. Plan with ${fmtUsd(standing.accessibleTodayUsd)}. Keep trying to get the rest out.`,
    })
  }

  if (human.stage === 'buildIncome') {
    push({
      id: 'income',
      tag: 'before markets',
      title: 'Try to earn more before you invest',
      body:
        human.marketIncomeMonthUsd < human.upliftMonthlyUsd
          ? `If you invest ${fmtUsd(human.investableUsd)}, you might get about ${fmtUsd(human.marketIncomeMonthUsd)} a month. If you earn ${fmtUsd(human.upliftMonthlyUsd)} more a month, you get far more. So spend your time and money on a skill, a course or a better job first.`
          : 'Your savings are already large, but your income is not steady. Make it steady first, so you never have to sell your investments to pay a bill.',
    })
  }

  if (tiering.shortfallUsd > 0) {
    push({
      id: 'buffer',
      tag: 'first',
      title: `Save enough to pay for ${tiering.bufferTargetMonths} months`,
      body: `You need ${fmtUsd(tiering.shortfallUsd)} more. Keep it somewhere you can take it out any day. This is your rainy-day money. It pays the bills if you lose your job or something breaks.`,
    })
  }

  // Concentration among the money you can actually move between banks.
  const reachable = state.accounts
    .filter((a) => a.access === 'today' && Number.isFinite(a.amount) && a.amount > 0)
    .map((a) => toUsd(a.amount, a.currency))
  const reachTotal = reachable.reduce((s, x) => s + x, 0)
  const reachLargestPct = reachTotal > 0 && reachable.length ? (Math.max(...reachable) / reachTotal) * 100 : 0
  // Below about two thousand dollars, a second account is more admin than protection.
  if (reachLargestPct > 70 && reachTotal >= 2000) {
    push({
      id: 'split',
      tag: 'first',
      title: 'Open a second account in another bank or app',
      body: `Most of the money you can use (${reachLargestPct.toFixed(0)} percent) is in one place. If that place has a problem, you could lose access to it. Put some in another bank or app, in your own name.`,
    })
  }

  if (standing.nonTransferablePct > 40 && standing.deployableUsd > 0) {
    push({
      id: 'route',
      tag: 'first',
      title: 'Find a way to send money abroad',
      body: 'Much of your money can’t leave the country. Find one way to send money out now, while nothing is wrong. Test it with a small amount.',
    })
  }

  const investing = human.stage === 'invest' && flow.spendUsd > 0

  if (tiering.growthUsd > 0 && !investing) {
    push({
      id: 'park',
      tag: 'then',
      title: 'Do not invest until your income is steady',
      body: `Keep enough for ${tiering.bufferTargetMonths} months where you can take it out any day. Keep the rest somewhere safe too, until you earn about the same every month.`,
    })
  }

  if (tiering.growthUsd > 0 && investing && noBrokerRoute) {
    push({
      id: 'noBroker',
      tag: 'then',
      title: 'See what you can do without an account abroad',
      body: `You said you can’t open an investing account abroad. You can still pay off any debt, which saves you the interest. Some people also buy gold coins or bars, or keep cash in a strong currency outside a weak bank. Check again once a year, because the rules often change.`,
    })
  }

  if (tiering.growthUsd > 0 && investing && !hasBrokerage && !noBrokerRoute) {
    push({
      id: 'broker',
      tag: 'then',
      title: 'Open an investing account',
      body: 'You open it with an investing app or a broker, a company that buys investments for you. It takes a few days. The account must be in your own name, and so must the bank account you pay from. The “Grow it” tab explains more.',
    })
  }

  if (tiering.growthUsd > 0 && investing && !noBrokerRoute) {
    push({
      id: 'buy',
      tag: 'then',
      title: `Invest your ${fmtUsd(tiering.growthUsd)} in two or three steps`,
      body: 'You pay a fee each time you buy, so do not buy in many small steps. Start with the biggest parts of the split in your plan. Add the small parts later.',
    })
  }

  if (flow.freeMonthlyUsd > 0) {
    push({
      id: 'automate',
      tag: 'ongoing',
      title: `Save ${fmtUsd(flow.freeMonthlyUsd)} every month, automatically`,
      body: 'Ask your bank or app to move it on the day you get paid. Then you do not have to remember, and you do not miss it.',
    })
  }

  // Only for someone who has a mix to check.
  if (hasBrokerage || (tiering.growthUsd > 0 && investing)) push({
    id: 'review',
    tag: 'ongoing',
    title: 'Check it twice a year, then leave it alone',
    body: 'Prices go up and down every day, and you do not need to watch. Twice a year, check your split. If one part has moved by more than about five points, buy or sell a little to bring it back.',
  })

  return out
}
