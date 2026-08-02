import { useEffect, useMemo, useRef, useState } from 'react'

export interface CityOption {
  value: string
  label: string
}

interface CityPickerProps {
  label: string
  value: string
  options: readonly CityOption[]
  onChange: (value: string) => void
}

/** 可搜索、可滚动、深色主题的城市选择器，替代原生 <select>。 */
export function CityPicker({ label, value, options, onChange }: CityPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const selected = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) return
    function handleClickOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const filtered = useMemo(() => {
    const keyword = query.trim()
    return keyword ? options.filter((option) => option.label.includes(keyword)) : options
  }, [options, query])

  function choose(next: string) {
    onChange(next)
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="city-picker" ref={rootRef}>
      <button
        type="button"
        className="city-picker__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="city-picker__body">
          <span className="city-picker__label">{label}</span>
          <span className="city-picker__value">{selected?.label ?? '请选择城市'}</span>
        </span>
        <span className="city-picker__chev" aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className="city-picker__panel">
          <input
            className="city-picker__search"
            type="text"
            autoFocus
            placeholder="搜索城市…"
            aria-label="搜索城市"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className="city-picker__list" role="listbox" aria-label={label}>
            {filtered.length === 0 && <li className="city-picker__empty">未找到城市</li>}
            {filtered.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  className={`city-picker__option${option.value === value ? ' is-active' : ''}`}
                  onClick={() => choose(option.value)}
                >
                  {option.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
