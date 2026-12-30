import { EmptyState } from "../Components/Feedback/Feedback";
import { usePageTitle } from "../hooks/usePageTitle";

const NotFound = () => {
  usePageTitle("Page not found");

  return (
    <section style={{ padding: "140px 5% 80px", minHeight: "60vh" }}>
      <EmptyState
        title="404 — Page not found"
        actionTo="/"
        actionLabel="Back to home"
      >
        The page you're looking for doesn't exist or has moved.
      </EmptyState>
    </section>
  );
};

export default NotFound;
