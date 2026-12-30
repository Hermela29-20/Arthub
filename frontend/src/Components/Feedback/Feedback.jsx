import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import "./Feedback.css";

export function Loading({ label = "Loading..." }) {
  return (
    <p className="feedback feedback-loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </p>
  );
}

Loading.propTypes = { label: PropTypes.string };

export function ErrorState({ error, onRetry }) {
  return (
    <div className="feedback feedback-error" role="alert">
      <p>{error?.message || "Something went wrong."}</p>
      {onRetry && (
        <button type="button" className="feedback-button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

ErrorState.propTypes = {
  error: PropTypes.shape({ message: PropTypes.string }),
  onRetry: PropTypes.func,
};

export function EmptyState({ title, children, actionTo, actionLabel }) {
  return (
    <div className="feedback feedback-empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {actionTo && (
        <Link to={actionTo} className="feedback-button">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

EmptyState.propTypes = {
  title: PropTypes.string.isRequired,
  children: PropTypes.node,
  actionTo: PropTypes.string,
  actionLabel: PropTypes.string,
};
