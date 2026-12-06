import type { ChangeEvent, FormEvent } from "react";
import { DIFFICULTIES, REGIONS } from "../constants";
import type { Category, EventFilters as Filters } from "../types";

interface Props {
  categories: Category[];
  value: Filters;
  error: string;
  onChange: (value: Filters) => void;
  onApply: () => void;
  onClear: () => void;
}

export default function EventFilters({ categories, value, error, onChange, onApply, onClear }: Props) {
  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name } = e.target;
    const next = e.target instanceof HTMLInputElement && e.target.type === "checkbox"
      ? e.target.checked
      : e.target.value;
    onChange({ ...value, [name]: next });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onApply();
  }

  return (
    <form className="form filters" aria-label="Filtri" onSubmit={handleSubmit}>
      <h2>Filtri</h2>

      <label>
        Kategorija
        <select name="categoryId" value={value.categoryId} onChange={handleChange}>
          <option value="">Vse kategorije</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>

      <label>
        Regija
        <select name="region" value={value.region} onChange={handleChange}>
          <option value="">Vse regije</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </label>

      <label>
        Težavnost
        <select name="difficulty" value={value.difficulty} onChange={handleChange}>
          <option value="">Vse težavnosti</option>
          {DIFFICULTIES.map((d) => (
            <option key={d.value} value={d.value}>{d.label}</option>
          ))}
        </select>
      </label>

      <label>
        Datum od
        <input type="date" name="dateFrom" value={value.dateFrom} onChange={handleChange} />
      </label>

      <label>
        Datum do
        <input type="date" name="dateTo" value={value.dateTo} onChange={handleChange} />
      </label>

      <label className="checkbox">
        <input type="checkbox" name="freeOnly" checked={value.freeOnly} onChange={handleChange} />
        Samo dogodki s prostimi mesti
      </label>

      <button type="submit" className="btn btn-primary">Uporabi filtre</button>
      <button type="button" className="btn" onClick={onClear}>Počisti</button>

      {error && <p className="error">{error}</p>}
    </form>
  );
}
