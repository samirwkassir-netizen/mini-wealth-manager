import { useState } from 'react'
import {
  SCENARIOS,
  applyScenario,
  hardness,
  simulateBreaks,
  toUsd,
  touchedCurrencies,
  haircutRestricted,
  type Analysis,
  type AppState,
} from '../../engine'
import { Segmented, Why } from '../bits'
import { months, usd } from '../format'
import { splitByFreedom } from '../state'

const SCENARIO_TABS = [
  { value: 'hard', label: 'Hard months' },
  { value: 'gfc2008', label: '2008 crash' },
  { value: 'covid2020', label: 'Covid' },
  { value: 'inflation1974', label: '1970s' },
  { value: 'freeze', label: 'Bank freeze' },
]

export function BadYears({ a, state }: { a: Analysis; state: AppState }) {
  const [id, setId] = useState('hard')
  const [recovery, setRecovery] = useState(30)
  const t = a.tiering
  const parts = splitByFreedom(state)
  const atRisk = parts.slow + parts.stuck

  return (
    <div className="w-view">
      <div className="w-view-top w-view-top--row">
        <p className="w-view-big">What if things go wrong?</p>
        <Segmented size="sm" label="Scenario" value={id} onChange={setId} options={SCENARIO_TABS} />
      </div>

      {id === 'hard' ? (
        <HardMonths state={state} />
      ) : id === 'freeze' ? (
        <Freeze atRisk={atRisk} total={a.standing.totalUsd} recovery={recovery} setRecovery={setRecovery} />
      ) : (
        <Market a={a} id={id} amount={t.investableUsd} />
      )}
    </div>
  )
}

function HardMonths({ state }: { state: AppState }) {
  const [incomeStops, setIncomeStops] = useState(true)
  const [slowFreezes, setSlowFreezes] = useState(false)
  const [fall, setFall] = useState(0)
  // Only currencies that have repriced before get the dial; pegs and the euro stay put.
  const soft = touchedCurrencies(state.accounts, state.flows).filter((c) => hardness(c) >= 0.5)
  const fxShocks = Object.fromEntries(soft.map((c) => [c, -fall]))
  // Spending is held at its dollar value: when a currency falls, local prices follow.
  const flowsUsd = {
    ...state.flows,
    spendMonthly: toUsd(state.flows.spendMonthly || 0, state.flows.spendCurrency),
    spendCurrency: 'USD',
  }
  const r = simulateBreaks(state.accounts, flowsUsd, { incomeStops, slowMoneyFreezes: slowFreezes, fxShocks })
  const spend = r.spendAfterUsd

  if (spend <= 0) {
    return (
      <div className="w-empty">
        <p className="w-muted">Add what you spend each month on the left, and this plays your money forward, month by month.</p>
      </div>
    )
  }

  const slots = Array.from({ length: 25 }, (_, m) => r.timeline.find((p) => p.month === m)?.poolUsd ?? 0)
  const peak = Math.max(...slots, 1)

  return (
    <>
      <div className="w-dials" role="group" aria-label="What goes wrong">
        <label>
          <input type="checkbox" checked={incomeStops} onChange={(e) => setIncomeStops(e.currentTarget.checked)} />
          Income stops
        </label>
        <label>
          <input type="checkbox" checked={slowFreezes} onChange={(e) => setSlowFreezes(e.currentTarget.checked)} />
          Slow money freezes
        </label>
        {soft.length ? (
          <label>
            {soft.join(' and ')} {soft.length > 1 ? 'fall' : 'falls'}
            <input type="range" min={0} max={60} step={5} value={fall} onChange={(e) => setFall(Number(e.currentTarget.value))} />
            <output>{fall}%</output>
          </label>
        ) : null}
      </div>

      <div className="w-stress-head">
        <p className={`w-stress-num ${r.survivalMonths === null ? 'is-good' : 'is-bad'}`}>
          {r.survivalMonths === null ? 'You don’t run out' : r.survivalMonths === 0 ? 'Not even one month' : `You last ${r.survivalMonths} ${r.survivalMonths === 1 ? 'month' : 'months'}`}
          <small>{r.survivalMonths === null ? ' in five years' : r.survivalMonths === 0 ? ': the money you can use does not cover one month' : ' before the money you can use runs out'}</small>
        </p>
        <p className="w-muted">
          {incomeStops ? (
            <>With no income, {usd(spend)} a month comes out of your savings. </>
          ) : r.monthlyBurnUsd > 0 ? (
            <>You spend {usd(r.monthlyBurnUsd)} a month more than comes in. </>
          ) : (
            <>Income still covers spending. </>
          )}
          You start with {usd(r.startingPoolUsd)} you can use
          {r.dripTotalUsd > 0 ? <>, plus {usd(r.dripTotalUsd)} dripping in month by month</> : null}.{' '}
          <Why title="How this is worked out">
            <p>
              Your real jars, month by month: the money you can use first, then whatever the Slow jars pay out under the limit
              you gave. Stuck money, and Slow money with no limit, never arrives, because the tool will not count on money you
              could not count on.
            </p>
            <p>Nothing here predicts that your income stops or a currency falls. It answers: if it did, which month hurts.</p>
            <p>
              When a currency falls, your spending stays the same in dollars, as if local prices rise to match. That is close to
              what Lebanon lived through after 2019. Currencies tied to the dollar, and the euro, do not move with the slider.
            </p>
          </Why>
        </p>
      </div>

      <div className="w-runway" role="img" aria-label="Money you can use at the start of each month, for two years">
        {slots.map((v, m) => (
          <span key={m} className={v <= 0 ? 'is-out' : ''} style={{ height: `${Math.max(4, (v / peak) * 100)}%` }} title={`Month ${m}: ${usd(v)}`} />
        ))}
      </div>
      <p className="w-tiny">Money you can use at the start of each month, over two years.</p>

      {r.events.length ? (
        <ul className="w-events">
          {r.events.map((e) => (
            <li key={e.id}>
              <b>{e.month ? `Month ${e.month}. ` : ''}</b>
              {e.title}. <small>{e.detail}</small>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  )
}

function Market({ a, id, amount }: { a: Analysis; id: string; amount: number }) {
  const sc = SCENARIOS.find((s) => s.id === id)!
  if (amount <= 0) {
    return (
      <div className="w-empty">
        <p className="w-muted">
          None of your money is invested, so {sc.name.toLowerCase()} would not touch it directly. Your risk is the other kind:
          try <b>Bank freeze</b>.
        </p>
      </div>
    )
  }
  const r = applyScenario(a.allocation.weights, sc.shocks, amount, a.flow.spendUsd, a.allocation.stat.expectedReturn, sc)
  const rows = [...r.contributions].sort((x, y) => x.contribution - y.contribution)
  const maxAbs = Math.max(...rows.map((c) => Math.abs(c.shock)), 1)

  return (
    <>
      <div className="w-stress-head">
        <p className={`w-stress-num ${r.portfolioUsd < 0 ? 'is-bad' : 'is-good'}`}>
          {r.portfolioUsd >= 0 ? '+' : ''}
          {usd(r.portfolioUsd)}
          <small> ({r.portfolioPct >= 0 ? '+' : ''}{r.portfolioPct.toFixed(1)}%)</small>
        </p>
        <p className="w-muted">
          {r.portfolioUsd < 0 ? (
            <>
              On the {usd(amount)} you can move, in the suggested mix. That is {months(r.monthsOfSpendLost)} months of spending
              {r.yearsToRecover > 0 ? <>, back in about {months(r.yearsToRecover)} years if it grows as expected</> : null}.
            </>
          ) : (
            <>On the {usd(amount)} you can move, in the suggested mix. This one would have helped.</>
          )}{' '}
          <Why title={sc.name}>
            <p>{sc.summary}</p>
            <p>{sc.headline}</p>
            <p className="w-tiny">Lines marked "no data" show zero because no checked figure was found, not because nothing happened.</p>
          </Why>
        </p>
      </div>
      <ul className="w-stress">
        {rows.map((c) => (
          <li key={c.key}>
            <span className="w-stress-name">
              {c.label} <small>{Math.round(c.weight)}%</small>
            </span>
            <span className="w-stress-track">
              <span className="w-stress-zero" />
              {c.verified || c.shock !== 0 || c.key === 'cash' ? (
                <span
                  className={`w-stress-bar ${c.shock < 0 ? 'is-neg' : 'is-pos'}`}
                  style={{ width: `${(Math.abs(c.shock) / maxAbs) * 50}%` }}
                />
              ) : null}
            </span>
            <span className="w-stress-val">
              {c.verified || c.shock !== 0 || c.key === 'cash' ? `${c.shock > 0 ? '+' : ''}${c.shock.toFixed(0)}%` : 'no data'}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Freeze({
  atRisk,
  total,
  recovery,
  setRecovery,
}: {
  atRisk: number
  total: number
  recovery: number
  setRecovery: (n: number) => void
}) {
  if (atRisk <= 0) {
    return (
      <div className="w-empty">
        <p className="w-muted">
          None of your jars is Slow or Stuck. A bank freeze at home would be a bad week, not a lost ten years. That is the
          strongest spot to be in.
        </p>
      </div>
    )
  }
  const h = haircutRestricted(atRisk, total, recovery)
  return (
    <>
      <div className="w-stress-head">
        <p className="w-stress-num is-bad">
          {usd(-h.lost)}
          <small> ({h.lossPctOfNetWorth.toFixed(0)}% of everything you own)</small>
        </p>
        <p className="w-muted">
          If your Slow and Stuck money ({usd(atRisk)}) came back at {recovery} cents on the dollar.{' '}
          <Why title="This one is not history, it is a slider">
            <p>
              Lebanese savers have waited since 2019. In Egypt, Nigeria, Argentina and Türkiye, savings lost a big part of their
              value in the last ten years. Nobody knows how much of yours will come back, so you choose.
            </p>
          </Why>
        </p>
      </div>
      <label className="w-range">
        <span className="w-label">Cents back on the dollar</span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={recovery}
          onChange={(e) => setRecovery(Number(e.currentTarget.value))}
        />
        <output>{recovery}¢</output>
      </label>
      <p className="w-callout">Your plan does not change. It never counted on that money, and that is exactly why it was built this way.</p>
    </>
  )
}
