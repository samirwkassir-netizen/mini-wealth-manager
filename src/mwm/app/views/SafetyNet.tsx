import { CASH_EROSION, resolvePicks, type Analysis, type AppState } from '../../engine'
import { Why } from '../bits'
import { months, usd } from '../format'

export function SafetyNet({ a, state }: { a: Analysis; state: AppState }) {
  const f = a.flow
  const t = a.tiering
  const reach = f.runwayAccessibleMonths
  const all = f.runwayTotalMonths
  const target = t.bufferTargetMonths
  const n = Math.min(24, Math.max(6, target + 1, Math.ceil(Math.min(all, 24))))
  const gap = Math.max(0, f.spendUsd * target - a.standing.accessibleTodayUsd)
  const fillMonths = f.surplusUsd > 0 ? gap / f.surplusUsd : Infinity
  const picks = resolvePicks(state.profile, state.picks)

  if (f.spendUsd <= 0) {
    return (
      <div className="w-view w-empty">
        <p className="w-view-big">Add what you spend each month.</p>
        <p className="w-muted">Rainy-day money is counted in months of your own spending, so this needs that one number.</p>
      </div>
    )
  }

  return (
    <div className="w-view">
      <div className="w-view-top">
        <div>
          <p className="w-view-big">
            <span className="w-accent">{months(reach)}</span> {reach === 1 ? 'month' : 'months'} of spending you can really use
          </p>
          <p className="w-muted">
            Your goal: {target} months.{' '}
            <Why title={`Why ${target} months`}>
              <p>
                Everyone starts at three. The goal grows when money is stuck or slow, sits mostly in one place, is held in a
                currency that has lost value before, or when income is not steady. Yours:
              </p>
              <ul className="w-pop-list">
                {a.standing.fragility.parts.map((p) => (
                  <li key={p.key}>
                    {p.label}: <b>{p.points}</b> of {p.max}
                  </li>
                ))}
                <li>
                  Income: <b>{state.flows.incomeStability === 'recurring' ? 'steady' : state.flows.incomeStability === 'irregular' ? 'up and down, +2 months' : 'none yet, +3 months'}</b>
                </li>
              </ul>
            </Why>
          </p>
        </div>
      </div>

      <div className="w-months" role="img" aria-label={`${months(reach)} months you can really use, ${months(all)} months counting everything, goal ${target}`}>
        {Array.from({ length: n }, (_, i) => {
          const fill = Math.max(0, Math.min(1, reach - i))
          const owned = Math.max(0, Math.min(1, all - i))
          return (
            <span key={i} className={`w-month${i === target - 1 ? ' is-target' : ''}`}>
              <span className="w-month-owned" style={{ width: `${owned * 100}%` }} />
              <span className="w-month-fill" style={{ width: `${fill * 100}%` }} />
            </span>
          )
        })}
      </div>
      <ul className="w-key">
        <li>
          <span className="w-dot w-dot--free" /> You can use it
        </li>
        {all > reach + 0.05 ? (
          <li>
            <span className="w-dot w-dot--stuck" /> Yours, but out of reach ({months(all)} months in all)
          </li>
        ) : null}
        <li>
          <span className="w-tick" /> Goal
        </li>
      </ul>

      <dl className="w-facts">
        <div>
          <dt>Left over each month</dt>
          <dd className={f.surplusUsd < 0 ? 'is-bad' : ''}>
            {f.incomeUsd > 0 ? (
              <>
                {usd(f.surplusUsd)}
                <small> a month{f.surplusUsd > 0 ? `, ${Math.round(f.savingsRatePct)}% of income` : ''}</small>
              </>
            ) : (
              <>No income yet</>
            )}
          </dd>
        </div>
        <div>
          <dt>Still to save</dt>
          <dd>
            {gap <= 0 ? (
              <>Done</>
            ) : (
              <>
                {usd(gap)}
                <small>{Number.isFinite(fillMonths) ? ` · about ${months(fillMonths)} months of saving` : ' · needs something left over each month'}</small>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Where to keep it</dt>
          <dd>
            Cash you can get to, plus a very safe fund{' '}
            <Why title={picks.cash.name}>
              <p>
                <b>{picks.cash.tickers}</b>. {picks.cash.coverage.replace(/\.$/, '')}. It costs {picks.cash.ter}% a year.
              </p>
              <p>
                It holds short US government loans, pays about the US interest rate, and you can sell it on any working day.
                That is all rainy-day money has to do: be boring and be there. Money in a local bank only counts while you
                can actually take it out.
              </p>
            </Why>
          </dd>
        </div>
      </dl>

      <p className="w-tiny">
        Cash that just sits also shrinks: a dollar kept since {CASH_EROSION.startLabel}, when Lebanon’s banking crisis began,
        bought {CASH_EROSION.purchasingPowerLostPct} percent less in the US by {CASH_EROSION.endLabel}.{' '}
        <Why title={CASH_EROSION.label}>
          <p>
            US consumer prices rose {CASH_EROSION.pricesRosePct} percent from {CASH_EROSION.startLabel} to {CASH_EROSION.endLabel}{' '}
            (the official US price index, {CASH_EROSION.startIndex} to {CASH_EROSION.endIndex}). That is about{' '}
            {CASH_EROSION.annualLossPct} percent of buying power lost each year.
          </p>
          <p>{CASH_EROSION.caution}</p>
          <p>
            <a href={CASH_EROSION.sourceUrl} target="_blank" rel="noopener noreferrer">
              BLS CPI release
            </a>
          </p>
        </Why>
      </p>
    </div>
  )
}
