'use client'

import { useRef, useState } from 'react'

const PANEL =
  'absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-[#E7DECE] bg-white py-1 shadow-lg'
const OPTION = 'cursor-pointer px-3 py-2 text-sm hover:bg-[#F1E7D6]'

function filterOptions(options: string[], query: string, exclude: string[] = []): string[] {
  const q = query.trim().toLowerCase()
  const ex = new Set(exclude.map((e) => e.toLowerCase()))
  return options
    .filter((o) => !ex.has(o.toLowerCase()))
    .filter((o) => (q ? o.toLowerCase().includes(q) : true))
    .slice(0, 8)
}

/** Single-value combobox: type freely, pick from suggestions. */
export function Autocomplete({
  value,
  onChange,
  options,
  placeholder,
  className,
}: {
  value: string
  onChange: (v: string) => void
  options: string[]
  placeholder?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(-1)
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const matches = filterOptions(options, value)
  const showPanel = open && matches.length > 0 && !(matches.length === 1 && matches[0] === value)

  const inputCls = className ?? 'w-full rounded-xl border border-[#E7DECE] bg-white px-3 py-2.5'

  function choose(v: string) {
    onChange(v)
    setOpen(false)
    setHi(-1)
  }

  return (
    <div className="relative">
      <input
        className={inputCls}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setHi(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          blurTimer.current = setTimeout(() => setOpen(false), 120)
        }}
        onKeyDown={(e) => {
          if (!showPanel) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setHi((h) => Math.min(h + 1, matches.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setHi((h) => Math.max(h - 1, 0))
          } else if (e.key === 'Enter' && hi >= 0) {
            e.preventDefault()
            choose(matches[hi])
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
      />
      {showPanel && (
        <ul className={PANEL}>
          {matches.map((m, i) => (
            <li
              key={m}
              className={OPTION}
              style={i === hi ? { background: '#F1E7D6' } : undefined}
              onMouseDown={(e) => {
                e.preventDefault()
                if (blurTimer.current) clearTimeout(blurTimer.current)
                choose(m)
              }}
            >
              {m}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Multi-value combobox rendering chips. Type to filter, Enter/comma/click to add. */
export function TagAutocomplete({
  values,
  onChange,
  options,
  placeholder,
}: {
  values: string[]
  onChange: (v: string[]) => void
  options: string[]
  placeholder?: string
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const matches = filterOptions(options, query, values)

  function add(raw: string) {
    const v = raw.trim()
    if (!v) return
    if (!values.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...values, v])
    setQuery('')
  }
  function removeAt(i: number) {
    onChange(values.filter((_, idx) => idx !== i))
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E7DECE] bg-white px-2 py-2">
        {values.map((v, i) => (
          <span
            key={`${v}-${i}`}
            className="inline-flex items-center gap-1 rounded-full bg-[#F1E7D6] px-2.5 py-0.5 text-xs"
            style={{ color: '#5C5448' }}
          >
            {v}
            <button
              type="button"
              onClick={() => removeAt(i)}
              className="text-[#8A8275] hover:text-[#5C5448]"
              aria-label={`Remove ${v}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          className="min-w-[8rem] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none"
          placeholder={values.length ? '' : placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setOpen(false), 120)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add(query)
            } else if (e.key === 'Backspace' && !query && values.length) {
              removeAt(values.length - 1)
            } else if (e.key === 'Escape') {
              setOpen(false)
            }
          }}
        />
      </div>
      {open && matches.length > 0 && (
        <ul className={PANEL}>
          {matches.map((m) => (
            <li
              key={m}
              className={OPTION}
              onMouseDown={(e) => {
                e.preventDefault()
                if (blurTimer.current) clearTimeout(blurTimer.current)
                add(m)
              }}
            >
              {m}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
