import { useState } from "react";
import {
  deleteComment,
  getComments,
  postComment,
  updateComment,
} from "../../api";
import { useAsync } from "../../hooks/useAsync";
import { useToast } from "../../hooks/useToast";
import { formatDate } from "../../utils/format";
import { ErrorState, Loading } from "../Feedback/Feedback";
import "./Comment.css";

const Comments = () => {
  const { push } = useToast();
  const { data, loading, error, reload } = useAsync(
    (signal) => getComments(signal),
    [],
  );
  const comments = data ?? [];

  const [name, setName] = useState("");
  const [newComment, setNewComment] = useState("");
  const [posting, setPosting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");

  const handlePost = async (e) => {
    e.preventDefault();
    setPosting(true);
    try {
      await postComment({ name, comment: newComment });
      setNewComment("");
      reload();
    } catch (err) {
      push(err.message, "error");
    } finally {
      setPosting(false);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setDraft(c.comment);
  };

  const saveEdit = async (id) => {
    try {
      await updateComment(id, draft);
      setEditingId(null);
      reload();
    } catch (err) {
      push(err.message, "error");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await deleteComment(id);
      reload();
    } catch (err) {
      push(err.message, "error");
    }
  };

  return (
    <div className="comments-container">
      <form className="comment-form" onSubmit={handlePost}>
        <input
          type="text"
          placeholder="Your name"
          aria-label="Your name"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          placeholder="Write a comment..."
          aria-label="Your comment"
          required
          maxLength={1000}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button type="submit" disabled={posting}>
          {posting ? "Posting..." : "Post comment"}
        </button>
      </form>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data && loading ? (
        <Loading label="Loading comments..." />
      ) : comments.length === 0 ? (
        <p className="comment-empty">
          No comments yet — start the conversation.
        </p>
      ) : (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="comment-item">
              <div className="comment-header">
                <strong>{c.name}</strong>
                <small>{formatDate(c.date)}</small>
              </div>

              {editingId === c.id ? (
                <>
                  <textarea
                    className="comment-edit"
                    aria-label="Edit comment"
                    maxLength={1000}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <div className="comment-actions">
                    <button
                      type="button"
                      onClick={() => saveEdit(c.id)}
                      disabled={!draft.trim()}
                    >
                      Save
                    </button>
                    <button type="button" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p>{c.comment}</p>
                  {Boolean(c.is_owner) && (
                    <div className="comment-actions">
                      <button type="button" onClick={() => startEdit(c)}>
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(c.id)}>
                        Delete
                      </button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Comments;
