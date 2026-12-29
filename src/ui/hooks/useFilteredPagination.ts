import { useState } from "react";

export interface FilteredPaginationOptions<T> {
  text: string;
  pageSize?: number;
  name?: (row: T) => string;
  matches?: (row: T, query: string) => boolean;
}

export function useFilteredPagination<T>(
  rows: readonly T[],
  { text, pageSize, name, matches }: FilteredPaginationOptions<T>,
) {
  const [page, setPage] = useState(0);
  const query = text.trim().toLowerCase();
  const filtered = rows.filter(
    (row) =>
      (matches === undefined || matches(row, query)) &&
      (name === undefined || name(row).toLowerCase().includes(query)),
  );
  const activePage =
    pageSize === undefined ? 0 : Math.min(page, Math.max(0, Math.ceil(filtered.length / pageSize) - 1));
  const visible =
    pageSize === undefined
      ? filtered
      : filtered.slice(activePage * pageSize, (activePage + 1) * pageSize);
  return { visible, matches: filtered, page: activePage, setPage };
}