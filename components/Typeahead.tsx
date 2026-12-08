"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Check, Search, X } from "lucide-react";

export interface TypeaheadProps<T> {
  items: T[];
  getId: (item: T) => string;
  /** Case-folded query; return true if the item should stay in the list. */
  matches: (item: T, query: string) => boolean;
  renderOption: (item: T, selected: boolean) => ReactNode;
  selectedId: string | null;
  onSelect: (item: T) => void;
  placeholder: string;
  /** Accessible name for the input. */
  label: string;
  emptyText: string;
  /** Leading icon inside the input. Defaults to a magnifier. */
  icon?: ReactNode;
}

/**
 * Type-in search + filtered list of option cards. No <select>, no popover:
 * the list renders inline under the input so nothing is clipped by a parent
 * and it works on touch. Implements the ARIA combobox/listbox pattern with
 * arrow-key navigation.
 */
export default function Typeahead<T>({
  items,
  getId,
  matches,
  renderOption,
  selectedId,
  onSelect,
  placeholder,
  label,
  emptyText,
  icon,
}: TypeaheadProps<T>) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  // -1 = nothing highlighted yet (so the selected row is the only "chosen" one).
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((item) => matches(item, q)) : items;
  }, [items, matches, query]);

  // While typing, the first match is the Enter target; with an empty query nothing is.
  useEffect(() => {
    setActive(query.trim() ? 0 : -1);
  }, [query]);

  // Keep the highlighted row in view while arrowing through a long list.
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = useCallback(
    (item: T) => {
      onSelect(item);
      setQuery("");
      setOpen(false);
    },
    [onSelect],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActive((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      if (open && active >= 0 && filtered[active]) {
        e.preventDefault();
        choose(filtered[active]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  };

  const activeId = open && active >= 0 && filtered[active] ? `${uid}-opt-${active}` : undefined;

  return (
    <div
      ref={wrapRef}
      className="tp"
      onBlur={(e) => {
        // Close only when focus leaves the whole widget (tab away / click out).
        if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <div className="typeahead-wrap">
        <span className="typeahead-icon" aria-hidden="true">
          {icon ?? <Search size={18} />}
        </span>
        <input
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          className="typeahead-input tp-input"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {query ? (
          <button
            type="button"
            className="tp-clear"
            aria-label="Clear search"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setQuery("")}
          >
            <X size={14} />
          </button>
        ) : null}
      </div>

      <span className="tp-sr" aria-live="polite">
        {open ? `${filtered.length} ${filtered.length === 1 ? "match" : "matches"}` : ""}
      </span>

      {open ? (
        <div ref={listRef} id={listId} role="listbox" aria-label={label} className="tp-list">
          {filtered.length === 0 ? (
            <div className="tp-empty">{emptyText}</div>
          ) : (
            filtered.map((item, i) => {
              const id = getId(item);
              const selected = id === selectedId;
              return (
                <div
                  key={id}
                  id={`${uid}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={selected}
                  className={`tp-option${selected ? " selected" : ""}${i === active ? " active" : ""}`}
                  // preventDefault keeps focus in the input so onBlur doesn't
                  // close the list before the click lands.
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(item)}
                >
                  {renderOption(item, selected)}
                  {selected ? <Check size={16} className="tp-check" aria-hidden="true" /> : null}
                </div>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
