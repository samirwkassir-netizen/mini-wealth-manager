import { RISK_LEVELS, rates, toUsd, type Access, type Account, type AccountType, type AppState, type BrokerAccess, type DrawdownReaction, type Horizon, type IncomeStability, type RiskLevel } from '../engine'

/**
 * The four ways a pot of money can behave. The engine thinks in two
 * questions (can you reach it, can it leave the country); people think in
 * one. Each word below answers both at once.
 */
export type Freedom = 'free' | 'local' | 'slow' | 'stuck'

export const FREEDOMS: { value: Freedom; label: string; line: string }[] = [
  { value: 'free', label: 'Free', line: 'You can take it all out tomorrow, and send it abroad.' },
  { value: 'local', label: 'Local', line: 'You can spend it here, but it can’t easily leave the country.' },
  { value: 'slow', label: 'Slow', line: 'It comes out bit by bit: limits, queues or fees.' },
  { value: 'stuck', label: 'Stuck', line: 'You can see the balance, but you can’t get the money.' },
]

export function freedomOf(a: Pick<Account, 'access' | 'transferable'>): Freedom {
  if (a.access === 'restricted') return 'stuck'
  if (a.access === 'days') return 'slow'
  return a.transferable ? 'free' : 'local'
}

export const LABEL: Record<Freedom, string> = { free: 'Free', local: 'Local', slow: 'Slow', stuck: 'Stuck' }
export const HINT: Record<Freedom, string> = {
  free: 'use it anywhere',
  local: 'only works here',
  slow: 'a bit each month',
  stuck: 'can’t get it out',
}

/** What is in each kind of jar, in US dollars. */
export function splitByFreedom(state: AppState) {
  const out: Record<Freedom, number> = { free: 0, local: 0, slow: 0, stuck: 0 }
  for (const a of state.accounts) {
    if (!(a.amount > 0)) continue
    out[freedomOf(a)] += toUsd(a.amount, a.currency)
  }
  return out
}

export function withFreedom(a: Account, f: Freedom): Account {
  const map: Record<Freedom, { access: Access; transferable: boolean }> = {
    free: { access: 'today', transferable: true },
    local: { access: 'today', transferable: false },
    slow: { access: 'days', transferable: false },
    stuck: { access: 'restricted', transferable: false },
  }
  return { ...a, ...map[f], monthlyCap: f === 'slow' ? a.monthlyCap : null }
}

export const POT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'localBank', label: 'Bank here' },
  { value: 'internationalBank', label: 'Bank abroad' },
  { value: 'neobank', label: 'Wise, Revolut' },
  { value: 'brokerage', label: 'Investing account' },
  { value: 'cashHand', label: 'Cash' },
  { value: 'goldPhysical', label: 'Gold' },
  { value: 'crypto', label: 'Crypto' },
]

let seq = 0
export const newPot = (o: Partial<Account> = {}): Account => ({
  id: `p${Date.now().toString(36)}${(seq++).toString(36)}`,
  label: '',
  type: 'localBank',
  currency: 'USD',
  amount: 0,
  access: 'today',
  transferable: true,
  ...o,
})

/** Everything the screen needs beyond the engine's own state. */
export interface Ui {
  level: RiskLevel | null
}

const flows = (income: number, spend: number, stability: IncomeStability = 'recurring') => ({
  incomeMonthly: income,
  incomeCurrency: 'USD',
  incomeStability: stability,
  spendMonthly: spend,
  spendCurrency: 'USD',
  investPct: income > 0 ? Math.max(0, ((income - spend) / income) * 100) : 0,
  goals: [],
})

const profile = (horizonYears: Horizon = 10, drawdownReaction: DrawdownReaction = 'hold') => ({
  horizonYears,
  drawdownReaction,
  usPerson: false,
  emTilt: 'moderate' as const,
  includeProperty: true,
  brokerAccess: 'could' as const,
})

/**
 * Two people, same seven thousand dollars, same salary, same spending.
 * Invented, round, and chosen so the difference is the only variable.
 */
export const PRESETS: { id: string; name: string; line: string; state: AppState }[] = [
  {
    id: 'stuck',
    name: 'Stuck at home',
    line: 'Most of it in a local bank that rations withdrawals.',
    state: {
      accounts: [
        withFreedom(newPot({ id: 'a1', type: 'localBank', amount: 5000 }), 'stuck'),
        withFreedom(newPot({ id: 'a2', type: 'localBank', amount: 1020, monthlyCap: 300 }), 'slow'),
        withFreedom(newPot({ id: 'a3', type: 'neobank', amount: 980 }), 'free'),
      ],
      flows: flows(1200, 700),
      profile: profile(),
      picks: {},
    },
  },
  {
    id: 'free',
    name: 'Free to move',
    line: 'The same amount, in places that let it go.',
    state: {
      accounts: [
        withFreedom(newPot({ id: 'b1', type: 'neobank', amount: 3000 }), 'free'),
        withFreedom(newPot({ id: 'b2', type: 'internationalBank', amount: 4000 }), 'free'),
      ],
      flows: flows(1200, 700),
      profile: profile(),
      picks: {},
    },
  },
]

export const BLANK: AppState = {
  accounts: [newPot({ id: 'n1' })],
  flows: flows(0, 0),
  profile: profile(),
  picks: {},
}

/** Keep the investing share in step with what is actually left each month. */
export function syncInvestPct(s: AppState): AppState {
  const i = toUsd(s.flows.incomeMonthly || 0, s.flows.incomeCurrency)
  const o = toUsd(s.flows.spendMonthly || 0, s.flows.spendCurrency)
  const investPct = i > 0 ? Math.max(0, Math.min(100, ((i - o) / i) * 100)) : 0
  return investPct === s.flows.investPct ? s : { ...s, flows: { ...s.flows, investPct } }
}

/* ---------- share links: the state lives in the hash, never on a server ---------- */

type Packed = {
  a: [AccountType, string, number, Freedom, number?][]
  f: [number, string, IncomeStability, number, string]
  p: [Horizon, DrawdownReaction, 0 | 1, BrokerAccess?]
  l?: RiskLevel
}

const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))

export function encodeState(s: AppState, ui: Ui): string {
  const packed: Packed = {
    a: s.accounts
      .filter((x) => x.amount > 0)
      .map((x) => (x.monthlyCap ? [x.type, x.currency, x.amount, freedomOf(x), x.monthlyCap] : [x.type, x.currency, x.amount, freedomOf(x)])),
    f: [s.flows.incomeMonthly, s.flows.incomeCurrency, s.flows.incomeStability, s.flows.spendMonthly, s.flows.spendCurrency],
    p: [s.profile.horizonYears, s.profile.drawdownReaction, s.profile.usPerson ? 1 : 0, s.profile.brokerAccess],
  }
  if (ui.level) packed.l = ui.level
  return b64(JSON.stringify(packed))
}

/** A number from a link: 0 when it is not a real one, and never so big that the sums break (1e999 is Infinity). */
const money = (n: unknown) => (Number.isFinite(Number(n)) ? Math.min(Math.max(0, Number(n)), 1e15) : 0)

export function decodeState(hash: string): { state: AppState; ui: Ui } | null {
  try {
    const raw = hash.replace(/^#/, '')
    const m = raw.match(/(?:^|&)s=([^&]+)/)
    if (!m) return null
    const p = JSON.parse(unb64(m[1])) as Packed
    // A shared link is untrusted input: keep only values this tool knows.
    const codes = new Set(rates.map((r) => r.code))
    const ccy = (c: unknown) => (typeof c === 'string' && codes.has(c) ? c : 'USD')
    const types = new Set(POT_TYPES.map((t) => t.value))
    const freedoms = new Set(FREEDOMS.map((f) => f.value))
    p.a = (Array.isArray(p.a) ? p.a : []).slice(0, 8).map(([type, currency, amount, fr, cap]) => [
      types.has(type) ? type : 'localBank',
      ccy(currency),
      amount,
      freedoms.has(fr) ? fr : 'free',
      cap,
    ])
    p.f[1] = ccy(p.f[1])
    p.f[4] = ccy(p.f[4])
    if (!['none', 'irregular', 'recurring'].includes(p.f[2])) p.f[2] = 'recurring'
    if (![2, 5, 10, 20].includes(p.p[0])) p.p[0] = 10
    if (!['sell', 'hold', 'buy'].includes(p.p[1])) p.p[1] = 'hold'
    if (p.p[3] && !['have', 'could', 'no'].includes(p.p[3])) p.p[3] = 'could'
    if (p.l && !RISK_LEVELS.includes(p.l)) delete p.l
    const accounts = p.a.map(([type, currency, amount, fr, cap], i) =>
      withFreedom(
        newPot({ id: `h${i}`, type, currency, amount: money(amount), monthlyCap: cap ? money(cap) : null }),
        fr,
      ),
    )
    const [income, incomeCurrency, incomeStability, spend, spendCurrency] = p.f
    const state: AppState = syncInvestPct({
      accounts: accounts.length ? accounts : [newPot({ id: 'h0' })],
      flows: { ...flows(money(income), money(spend), incomeStability), incomeCurrency, spendCurrency },
      profile: { ...profile(p.p[0], p.p[1]), usPerson: p.p[2] === 1, brokerAccess: p.p[3] ?? 'could' },
      picks: {},
    })
    return { state, ui: { level: p.l ?? null } }
  } catch {
    return null
  }
}
