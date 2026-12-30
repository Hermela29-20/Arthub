import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Resets the scroll position on navigation, like a normal multi-page site. */
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
