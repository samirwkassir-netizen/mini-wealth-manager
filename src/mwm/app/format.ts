/* Number formatting shared by the screen and the share image. No React here. */

export const usd = (n: number) => {
  const v = Math.round(Math.abs(n))
  return `${n < 0 ? '−' : ''}$${v.toLocaleString('en-US')}`
}

export const months = (m: number) => (m >= 10 ? Math.round(m).toString() : m.toFixed(1).replace(/\.0$/, ''))
