/* Small spreadsheet engine: reads formulas with its own parser, never runs
   text as code. */
export type Cells = Readonly<Record<string, string>>
type Value = number | string

export class FormulaError extends Error {}

const names: Readonly<Record<string, string>> = {
  SUMA: 'SUM', SOMA: 'SUM', PROMEDIO: 'AVERAGE', MÉDIA: 'AVERAGE', MEDIA: 'AVERAGE', CONTAR: 'COUNT', 'CONT.NÚM': 'COUNT',
  MÍN: 'MIN', MÍNIMO: 'MIN', MÁXIMO: 'MAX', MÁX: 'MAX', REDONDEAR: 'ROUND', ARRED: 'ROUND', SI: 'IF', SE: 'IF',
}

export const columnName = (index: number) => String.fromCharCode(65 + index)

const parseNumber = (text: string) => {
  const clean = text.trim().replace(/^(-?\d+),(\d+)$/, '$1.$2')
  return /^-?(\d+\.?\d*|\.\d+)%?$/.test(clean) ? parseFloat(clean) / (clean.endsWith('%') ? 100 : 1) : null
}

function number(value: Value): number {
  if (typeof value === 'number') return value
  if (!value) return 0
  const parsed = parseNumber(value)
  if (parsed === null) throw new FormulaError('#VALUE!')
  return parsed
}

export function evaluate(cells: Cells, id: string, trail: readonly string[] = []): Value {
  const raw = cells[id] ?? ''
  if (!raw.startsWith('=')) return parseNumber(raw) ?? raw
  if (trail.includes(id)) throw new FormulaError('#REF!')
  const tokens = raw.slice(1).match(/"[^"]*"|\d+\.?\d*|\.\d+|\$?[A-Z]\$?\d+(?![\p{L}\d(])|[\p{L}][\p{L}\d.]*|<=|>=|<>|[-+*/^&=<>(),;:%]|\S/giu) ?? []
  const path = [...trail, id]
  let at = 0
  const take = (...options: string[]) => options.includes(tokens[at]) ? tokens[at++] : null
  const need = (token: string) => { if (!take(token)) throw new FormulaError('#ERROR!') }
  const reference = (token: string) => token.replaceAll('$', '').toUpperCase()

  function argument(): readonly Value[] {
    const first = tokens[at] ?? ''
    if (/^\$?[A-Z]\$?\d+$/i.test(first) && tokens[at + 1] === ':') {
      const [a, b] = [reference(first), reference(tokens[at + 2] ?? '')]
      if (!/^[A-Z]\d+$/.test(b)) throw new FormulaError('#REF!')
      at += 3
      const [c1, c2] = [a.charCodeAt(0), b.charCodeAt(0)].sort((x, y) => x - y)
      const [r1, r2] = [Number(a.slice(1)), Number(b.slice(1))].sort((x, y) => x - y)
      if (r2 > 1000) throw new FormulaError('#REF!')
      const values: Value[] = []
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) values.push(evaluate(cells, String.fromCharCode(c) + r, path))
      return values
    }
    return [comparison()]
  }

  function call(name: string): Value {
    const args: (readonly Value[])[] = []
    if (!take(')')) {
      do args.push(argument()); while (take(',', ';'))
      need(')')
    }
    const numbers = args.flat().flatMap(value => typeof value === 'number' ? [value] : [])
    switch (names[name] ?? name) {
      case 'SUM': return numbers.reduce((a, b) => a + b, 0)
      case 'AVERAGE': if (!numbers.length) throw new FormulaError('#DIV/0!'); return numbers.reduce((a, b) => a + b, 0) / numbers.length
      case 'COUNT': return numbers.length
      case 'MIN': return numbers.length ? Math.min(...numbers) : 0
      case 'MAX': return numbers.length ? Math.max(...numbers) : 0
      case 'ABS': return Math.abs(number(args[0]?.[0] ?? ''))
      case 'ROUND': { const k = 10 ** number(args[1]?.[0] ?? 0); return Math.round(number(args[0]?.[0] ?? '') * k) / k }
      case 'IF': return number(args[0]?.[0] ?? '') ? args[1]?.[0] ?? 1 : args[2]?.[0] ?? 0
      default: throw new FormulaError('#NAME?')
    }
  }

  function primary(): Value {
    const token = tokens[at++]
    if (token === undefined) throw new FormulaError('#ERROR!')
    let value: Value
    if (token === '(') { value = comparison(); need(')') }
    else if (token === '-') return -number(primary())
    else if (token === '+') return primary()
    else if (token.startsWith('"')) value = token.slice(1, -1)
    else if (/^[\d.]/.test(token)) value = parseFloat(token)
    else if (take('(')) value = call(token.toUpperCase())
    else if (/^\$?[A-Z]\$?\d+$/i.test(token)) value = evaluate(cells, reference(token), path)
    else throw new FormulaError('#NAME?')
    return take('%') ? number(value) / 100 : value
  }
  function power(): Value { let left = primary(); while (take('^')) left = number(left) ** number(primary()); return left }
  function product(): Value {
    let left = power()
    for (let sign = take('*', '/'); sign; sign = take('*', '/')) {
      const right = number(power())
      if (sign === '/' && !right) throw new FormulaError('#DIV/0!')
      left = sign === '*' ? number(left) * right : number(left) / right
    }
    return left
  }
  function sum(): Value {
    let left = product()
    for (let sign = take('+', '-', '&'); sign; sign = take('+', '-', '&')) {
      const right = product()
      left = sign === '&' ? `${left}${right}` : number(left) + (sign === '+' ? 1 : -1) * number(right)
    }
    return left
  }
  function comparison(): Value {
    const left = sum()
    const sign = take('=', '<', '>', '<=', '>=', '<>')
    if (!sign) return left
    const right = sum()
    const result = sign === '=' ? left === right : sign === '<>' ? left !== right : sign === '<' ? left < right
      : sign === '>' ? left > right : sign === '<=' ? left <= right : left >= right
    return result ? 1 : 0
  }

  const value = comparison()
  if (at < tokens.length) throw new FormulaError('#ERROR!')
  return value
}

export function display(cells: Cells, id: string, locale: string): { text: string; kind: 'number' | 'text' | 'error' } {
  try {
    const value = evaluate(cells, id)
    if (typeof value === 'string') return { text: value, kind: 'text' }
    if (!Number.isFinite(value)) return { text: '#NUM!', kind: 'error' }
    return { text: value.toLocaleString(locale, { maximumFractionDigits: 4 }), kind: 'number' }
  } catch (error) {
    return { text: error instanceof FormulaError ? error.message : '#ERROR!', kind: 'error' }
  }
}
