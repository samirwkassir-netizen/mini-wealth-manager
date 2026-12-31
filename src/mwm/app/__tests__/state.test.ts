import { describe, expect, it } from 'vitest'
import { analyse, type AppState } from '../../engine'
import { PRESETS, decodeState, encodeState, splitByFreedom } from '../state'

const link = (packed: unknown) => '#s=' + btoa(typeof packed === 'string' ? packed : JSON.stringify(packed))
const moveIds = (s: AppState) => analyse(s).actions.map((m) => m.id)

describe('share links', () => {
  it('give back the same numbers after a round trip', () => {
    for (const preset of PRESETS) {
      const back = decodeState('#s=' + encodeState(preset.state, { level: 'Balanced' }))
      expect(back?.ui.level).toBe('Balanced')
      expect(splitByFreedom(back!.state)).toEqual(splitByFreedom(preset.state))
      expect(back!.state.flows.spendMonthly).toBe(preset.state.flows.spendMonthly)
    }
  })

  it('never let an impossible number reach the sums', () => {
    // 1e999 is valid JSON and reads as Infinity.
    const raw = '{"a":[["localBank","USD",1e999,"free"],["localBank","USD",-50,"free"]],"f":[1e999,"USD","recurring",700,"USD"],"p":[10,"hold",0]}'
    const { state } = decodeState(link(raw))!
    const numbers = [...state.accounts.map((a) => a.amount), state.flows.incomeMonthly]
    expect(numbers.every((n) => Number.isFinite(n) && n >= 0)).toBe(true)
  })

  it('replace unknown values with safe defaults', () => {
    const { state } = decodeState(link({ a: [['moonBank', 'XXX', 100, 'maybe']], f: [0, 'XXX', 'often', 0, 'USD'], p: [3, 'panic', 0] }))!
    expect(state.accounts[0]).toMatchObject({ type: 'localBank', currency: 'USD', amount: 100 })
    expect(state.profile).toMatchObject({ horizonYears: 10, drawdownReaction: 'hold' })
  })

  it('ignore a link that is not one of ours', () => {
    expect(decodeState('#s=%%%')).toBeNull()
    expect(decodeState('#skill')).toBeNull()
  })
})

describe('the first moves', () => {
  const stuck = PRESETS.find((p) => p.id === 'stuck')!.state

  it('tell someone with Stuck money not to count on it', () => {
    expect(moveIds(stuck)).toContain('restricted')
  })

  it('suggest a second account only once there is enough money to split', () => {
    const onePot = (amount: number): AppState => ({ ...stuck, accounts: [{ ...stuck.accounts[2], amount }] })
    expect(moveIds(onePot(1500))).not.toContain('split')
    expect(moveIds(onePot(5000))).toContain('split')
  })

  it('does not call investing exactly what is left over too much', () => {
    expect(analyse(stuck).flow.flags.map((f) => f.id)).not.toContain('overcommit')
  })
})
