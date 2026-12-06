import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import EventCard from "../components/EventCard";
import type { EventListItem } from "../types";
import { apiUrl } from "../utils/api";
import { buildEventsPath, normalizeSearch, SEARCH_DEBOUNCE_MS } from "../utils/search";

interface ListQuery {
  search: string;
  page: number;
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [{ search, page }, setQuery] = useState<ListQuery>({ search: "", page: 1 });
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  function applySearch(input: string) {
    const next = normalizeSearch(input);
    setQuery((prev) => (next === prev.search ? prev : { search: next, page: 1 }));
  }

  function changePage(nextPage: number) {
    setQuery((prev) => ({ ...prev, page: nextPage }));
  }

  useEffect(() => {
    const timeout = setTimeout(() => applySearch(searchInput), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl(buildEventsPath(page, search)), { signal: controller.signal })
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
  }, [page, search]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    applySearch(searchInput);
  }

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

      {loading ? (
        <p className="muted">Nalagam dogodke ...</p>
      ) : events.length === 0 ? (
        <div className="empty-state">{search ? "Ni zadetkov" : "Trenutno ni objavljenih dogodkov."}</div>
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
    </div>
  );
}
