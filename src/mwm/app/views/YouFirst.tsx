import { defaultUplift, type Analysis } from '../../engine'
import { Why } from '../bits'
import { usd } from '../format'

export function YouFirst({ a, uplift, setUplift }: { a: Analysis; uplift: number; setUplift: (n: number) => void }) {
  const h = a.human
  // With nothing invested yet the blended mix has no return, so fall back to
  // the long-term mix the tool would build. Never show infinity on screen.
  const r = a.allocation.stat.expectedReturn > 0 ? a.allocation.stat.expectedReturn : a.growthOnly.stat.expectedReturn
  const value = r > 0 ? (uplift * 12) / (r / 100) : 0
  const monthly = (h.investableUsd * (r / 100)) / 12
  const multiple = h.investableUsd > 0 ? value / h.investableUsd : null
  const fallback = defaultUplift(a.flow.incomeUsd)

  return (
    <div className="w-view">
      <p className="w-view-big">
        {multiple === null || multiple >= 1
          ? 'With small savings, your income is the best thing you own.'
          : 'At this size, your investments earn more than a raise would. Protect them first.'}
      </p>

      <div className="w-compare">
        <div>
          <p className="w-k">{h.investableUsd > 0 ? <>Your {usd(h.investableUsd)}, invested, earns</> : <>Money you could invest earns</>}</p>
          <p className="w-mid">
            {usd(monthly)}
            <small> a month</small>
          </p>
        </div>
        <div>
          <p className="w-k">A raise of {usd(uplift)} a month is like having</p>
          <p className="w-mid w-accent">
            {usd(value)}
            <small> invested</small>
          </p>
        </div>
      </div>

      <label className="w-range">
        <span className="w-label">Extra money a month</span>
        <input type="range" min={50} max={2000} step={50} value={uplift} onChange={(e) => setUplift(Number(e.currentTarget.value))} />
        <output>{usd(uplift)}</output>
      </label>

      <p className="w-muted">
        {multiple !== null ? (
          <>
            That raise is worth <b>{multiple >= 10 ? Math.round(multiple) : multiple.toFixed(1)} times</b> what you can invest today.{' '}
          </>
        ) : null}
        {r > 0 ? <>At about {r.toFixed(1)}% a year, each extra dollar you earn every month is worth about {usd(12 / (r / 100))} in savings. </> : null}
        {multiple === null || multiple >= 1 ? <>A course, a skill or a better job usually beats any fund at this size. </> : null}
        <Why title="Is it worth spending on?">
          <p>Spend on it if you can say yes to two of these three:</p>
          <ol className="w-pop-list">
            <li>Will it pay you back within a year, in money you can name?</li>
            <li>Would it still matter if software did the cheap version of your job?</li>
            <li>Does it make the next step easier?</li>
          </ol>
          {uplift !== fallback ? null : <p className="w-tiny">The starting raise is a quarter of your income, up to a limit.</p>}
        </Why>
      </p>
    </div>
  )
}
