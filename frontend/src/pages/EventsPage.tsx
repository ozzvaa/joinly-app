import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import EventCard from "../components/EventCard";
import EventFilters from "../components/EventFilters";
import type { Category, EventFilters as Filters, EventListItem } from "../types";
import { apiUrl } from "../utils/api";
import { EMPTY_FILTERS, hasActiveFilters, validateFilters } from "../utils/filters";
import { buildEventsPath, normalizeSearch, SEARCH_DEBOUNCE_MS } from "../utils/search";

interface ListQuery {
  search: string;
  filters: Filters;
  page: number;
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [filterDraft, setFilterDraft] = useState<Filters>(EMPTY_FILTERS);
  const [filterError, setFilterError] = useState("");
  const [{ search, filters, page }, setQuery] = useState<ListQuery>({
    search: "",
    filters: EMPTY_FILTERS,
    page: 1,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  function applySearch(input: string) {
    const next = normalizeSearch(input);
    setQuery((prev) => (next === prev.search ? prev : { ...prev, search: next, page: 1 }));
  }

  function applyFilters() {
    const error = validateFilters(filterDraft);
    setFilterError(error ?? "");
    if (error) return;
    setQuery((prev) => ({ ...prev, filters: filterDraft, page: 1 }));
  }

  function clearFilters() {
    setFilterDraft(EMPTY_FILTERS);
    setFilterError("");
    setQuery((prev) => ({ ...prev, filters: EMPTY_FILTERS, page: 1 }));
  }

  function changePage(nextPage: number) {
    setQuery((prev) => ({ ...prev, page: nextPage }));
  }

  useEffect(() => {
    fetch(apiUrl("/api/categories"))
      .then((res) => res.json())
      .then((data) => setCategories(data));
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => applySearch(searchInput), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl(buildEventsPath(page, search, filters)), { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        setEvents(data.events);
        setTotalPages(data.totalPages);
      })
      .catch((error) => {
        if (!controller.signal.aborted) throw error;
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, search, filters]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    applySearch(searchInput);
  }

  const isFiltered = Boolean(search) || hasActiveFilters(filters);

  return (
    <div>
      <h1>Dogodki</h1>

      <form className="search-bar" role="search" onSubmit={handleSearchSubmit}>
        <input
          type="search"
          placeholder="Išči dogodke"
          aria-label="Išči dogodke po naslovu"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">Išči</button>
      </form>

      <div className="events-layout">
        <EventFilters
          categories={categories}
          value={filterDraft}
          error={filterError}
          onChange={setFilterDraft}
          onApply={applyFilters}
          onClear={clearFilters}
        />

        <section>
          {loading ? (
            <p className="muted">Nalagam dogodke ...</p>
          ) : events.length === 0 ? (
            <div className="empty-state">{isFiltered ? "Ni zadetkov" : "Trenutno ni objavljenih dogodkov."}</div>
          ) : (
            <>
              <div className="event-grid">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button className="btn" disabled={page === 1} onClick={() => changePage(page - 1)}>
                    ← Prejšnja
                  </button>
                  <span>Stran {page} od {totalPages}</span>
                  <button className="btn" disabled={page === totalPages} onClick={() => changePage(page + 1)}>
                    Naslednja →
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
