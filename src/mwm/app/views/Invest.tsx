import { useMemo } from 'react'
import {
  INSTRUMENTS,
  RISK_DESCRIPTION,
  RISK_LEVELS,
  outcomeBand,
  type Analysis,
  type AppState,
  type BrokerAccess,
  type DrawdownReaction,
  type Horizon,
  type RiskLevel,
} from '../../engine'
import accessData from '../../data/access.json'
import { Segmented, Why } from '../bits'
import { usd } from '../format'

export function Invest({
  a,
  state,
  level,
  setLevel,
  onUsPerson,
  onBroker,
  onProfile,
}: {
  a: Analysis
  state: AppState
  level: RiskLevel | null
  setLevel: (l: RiskLevel | null) => void
  onUsPerson: (v: boolean) => void
  onBroker: (v: BrokerAccess) => void
  onProfile: (p: { horizonYears?: Horizon; drawdownReaction?: DrawdownReaction }) => void
}) {
  const t = a.tiering
  const g = a.growthOnly
  const suggested = (a.risk as typeof a.risk & { suggested: RiskLevel }).suggested
  const band = outcomeBand(g.stat, t.growthUsd)
  const byId = useMemo(() => new Map(INSTRUMENTS.map((i) => [i.id, i])), [])
  const maxW = Math.max(...g.rows.map((r) => r.weight), 1)

  if (t.investableUsd <= 0) {
    return (
      <div className="w-view w-empty">
        <p className="w-view-big">Nothing here can be invested yet.</p>
        <p className="w-muted">
          An investing account abroad needs money that can leave the country, and none of your Free jars has money in it yet.
          Getting even a little into one is the first real step.
        </p>
      </div>
    )
  }

  if (t.growthUsd <= 0) {
    return (
      <div className="w-view w-empty">
        <p className="w-view-big">Not yet. That is the plan working.</p>
        <p className="w-muted">
          All {usd(t.investableUsd)} you can move belongs in your rainy-day money until it covers {t.bufferTargetMonths} months.
          After that, every extra dollar comes here, split the way the {a.risk.level.toLowerCase()} mix says.
        </p>
      </div>
    )
  }

  return (
    <div className="w-view">
      <div className="w-view-top w-view-top--row">
        <div>
          <p className="w-view-big">
            <span className="w-accent">{usd(t.growthUsd)}</span> you can invest
          </p>
          <p className="w-muted">What is left once {usd(t.safetyUsd + t.shortGoalsUsd)} stays as rainy-day money.</p>
        </div>
        <div className="w-level">
          <Segmented<RiskLevel>
            size="sm"
            label="How bumpy a ride"
            value={a.risk.level}
            onChange={(l) => setLevel(l === suggested ? null : l)}
            options={RISK_LEVELS.map((l) => ({ value: l, label: l, title: RISK_DESCRIPTION[l] }))}
          />
          <p className="w-tiny">
            {level && level !== suggested ? <>Your pick. We suggest {suggested}.</> : <>Picked from your answers.</>}{' '}
            <Why title={a.risk.level}>
              <p>{RISK_DESCRIPTION[a.risk.level]}</p>
              {a.risk.override ? <p>{a.risk.override}</p> : null}
              <p className="w-tiny">
                Your score, {a.risk.score} of {a.risk.max}: {a.risk.parts.map((p) => `${p.label.toLowerCase()} ${p.points}/${p.max}`).join(', ')}.
              </p>
            </Why>
          </p>
        </div>
      </div>

      <div className="w-about" role="group" aria-label="About you">
        <div className="w-field">
          <span className="w-label">
            You might need it in{' '}
            <Why title="Two questions decide the mix">
              <p>
                How long until you need the money, and what you would really do if it dropped by 30 percent. An honest
                "Sell" is worth more than a brave answer you would not stick to.
              </p>
            </Why>
          </span>
          <Segmented<Horizon>
            size="sm"
            label="Years until you need the money"
            value={state.profile.horizonYears}
            onChange={(v) => onProfile({ horizonYears: v })}
            options={[
              { value: 2, label: '2 yrs' },
              { value: 5, label: '5 yrs' },
              { value: 10, label: '10 yrs' },
              { value: 20, label: '20+' },
            ]}
          />
        </div>
        <div className="w-field">
          <span className="w-label">If it dropped 30%, you would</span>
          <Segmented<DrawdownReaction>
            size="sm"
            label="What you would do if it dropped by 30 percent"
            value={state.profile.drawdownReaction}
            onChange={(v) => onProfile({ drawdownReaction: v })}
            options={[
              { value: 'sell', label: 'Sell' },
              { value: 'hold', label: 'Wait' },
              { value: 'buy', label: 'Buy more' },
            ]}
          />
        </div>
      </div>

      <ul className="w-alloc">
        {g.rows.map((r) => {
          const ins = byId.get(r.instrumentId)
          return (
            <li key={r.key}>
              <span className="w-alloc-name">
                {r.label}
                <small>{ins ? ins.id : ''}</small>
              </span>
              <span className="w-alloc-bar">
                <span className={`w-alloc-fill w-c-${r.key}`} style={{ width: `${(r.weight / maxW) * 100}%` }} />
              </span>
              <span className="w-alloc-pct">{Math.round(r.weight)}%</span>
              <span className="w-alloc-usd">{usd(r.usd)}</span>
            </li>
          )
        })}
      </ul>

      <dl className="w-facts w-facts--3">
        <div>
          <dt>
            Might grow{' '}
            <Why title="Where this number comes from">
              <p>
                J.P. Morgan’s 2026 long-term forecasts, which look 10 to 15 years ahead. They change them every year, sometimes
                by more than a point. Treat it as a careful guess, not a promise.
              </p>
            </Why>
          </dt>
          <dd>
            {g.stat.expectedReturn.toFixed(1)}%<small> a year</small>
          </dd>
        </div>
        <div>
          <dt>A bad year could cost</dt>
          <dd className="is-bad">
            {usd(band.badYear - t.growthUsd)}
            <small> · about 1 year in 20</small>
          </dd>
        </div>
        <div>
          <dt>Fees</dt>
          <dd>
            {usd(g.stat.terUsdPerYear)}
            <small> a year</small>
          </dd>
        </div>
      </dl>

      <div className="w-invest-foot">
      <div className="w-dials">
        <span className="w-label">An investing account abroad?</span>
        <Segmented<BrokerAccess>
          size="sm"
          label="Can you open an investing account abroad?"
          value={state.profile.brokerAccess}
          onChange={onBroker}
          options={[
            { value: 'have', label: 'I have one' },
            { value: 'could', label: 'I could open one' },
            { value: 'no', label: 'Not really' },
          ]}
        />
      </div>
      <p className="w-tiny">
        <Why label="Where would I hold this?" title={accessData.broker.title}>
          <ul className="w-pop-list">
            {accessData.broker.points.map((pt) => (
              <li key={pt.claim}>
                {pt.claim}{' '}
                {pt.source ? (
                  <a href={pt.source} target="_blank" rel="noopener noreferrer">
                    source
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="w-tiny">Checked {accessData.meta.checkedOn}. Not a recommendation of any company.</p>
        </Why>
      </p>
      {state.profile.brokerAccess === 'no' ? (
        <p className="w-callout">Then this mix is a goal, not a shopping list. Your next steps say what still works without one.</p>
      ) : null}

      <label className="w-check">
        <input type="checkbox" checked={state.profile.usPerson} onChange={(e) => onUsPerson(e.currentTarget.checked)} />
        I am a US citizen or I live in the US
        <Why title="Why the fund names change">
          <p>
            If you are not American, a US fund loses 30% of its dividends to US tax, unless a tax treaty lowers it, and US
            inheritance tax can apply above $60,000 of US assets. An Irish fund holding the same shares loses only 15%, and
            does not count as a US asset. Americans should use US funds instead.
          </p>
          <p className="w-tiny">Sources: IRS rules for non-US investors, the US-Ireland tax treaty, IRS estate tax for non-residents.</p>
        </Why>
      </label>
      </div>
    </div>
  )
}
