import { useCallback, useMemo } from "react";
import { addFavoriteApi, getFavorites, removeFavoriteApi } from "../api";
import { useAsync } from "./useAsync";
import { useToast } from "./useToast";

/** Favourites for this browser, plus a toggle that keeps the list in sync. */
export function useFavorites() {
  const { push } = useToast();
  const { data, loading, error, reload } = useAsync(
    (signal) => getFavorites(signal),
    [],
  );

  const favorites = useMemo(() => data ?? [], [data]);
  const ids = useMemo(
    () => new Set(favorites.map((f) => f.artwork_id)),
    [favorites],
  );

  const toggle = useCallback(
    async (artworkId) => {
      try {
        if (ids.has(artworkId)) {
          await removeFavoriteApi(artworkId);
          push("Removed from favorites", "info");
        } else {
          await addFavoriteApi(artworkId);
          push("Saved to favorites");
        }
        reload();
      } catch (err) {
        push(err.message, "error");
      }
    },
    [ids, push, reload],
  );

  return { favorites, ids, loading, error, toggle, reload };
}
