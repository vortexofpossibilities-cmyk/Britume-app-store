
import React, { useState } from "react";

export interface AppReview {
  id: string;
  user: string;
  rating: number;
  comment: string;
  developerReply?: string;
}

interface Props {
  reviews: AppReview[];
  onAddReview: (rating: number, comment: string) => void;
  onReply: (reviewId: string, reply: string) => void;
  onReport: (reviewId: string) => void;
}

export default function AppReviews({
  reviews,
  onAddReview,
  onReply,
  onReport,
}: Props) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});

  function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!comment.trim()) return;

    onAddReview(rating, comment.trim());
    setComment("");
    setRating(5);
  }

  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  return (
    <section className="space-y-5 rounded-2xl border bg-white p-5">
      <div>
        <h2 className="text-xl font-bold">Ratings & Reviews</h2>
        <p className="text-sm text-gray-500">
          {average.toFixed(1)} out of 5 · {reviews.length} reviews
        </p>
      </div>

      <form onSubmit={submitReview} className="space-y-3">
        <label className="block text-sm font-medium">
          Your rating
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="mt-1 block w-full rounded-xl border p-3"
          >
            {[5, 4, 3, 2, 1].map((number) => (
              <option key={number} value={number}>
                {number} star{number === 1 ? "" : "s"}
              </option>
            ))}
          </select>
        </label>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience..."
          rows={3}
          className="w-full rounded-xl border p-3"
          required
        />

        <button className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white">
          Submit review
        </button>
      </form>

      <div className="space-y-4">
        {reviews.map((review) => (
          <article key={review.id} className="border-t pt-4">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-semibold">{review.user}</p>
                <p className="text-sm text-yellow-600">
                  {"★".repeat(Math.max(0, Math.min(5, review.rating)))}
                  {"☆".repeat(5 - Math.max(0, Math.min(5, review.rating)))}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onReport(review.id)}
                className="text-xs text-red-600"
              >
                Report
              </button>
            </div>

            <p className="mt-2 text-sm text-gray-700">{review.comment}</p>

            {review.developerReply && (
              <div className="mt-3 rounded-xl bg-gray-50 p-3">
                <p className="text-xs font-bold">Developer reply</p>
                <p className="text-sm">{review.developerReply}</p>
              </div>
            )}

            <div className="mt-3 flex gap-2">
              <input
                value={replies[review.id] || ""}
                onChange={(e) =>
                  setReplies((previous) => ({
                    ...previous,
                    [review.id]: e.target.value,
                  }))
                }
                placeholder="Developer reply..."
                className="min-w-0 flex-1 rounded-lg border p-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  const reply = (replies[review.id] || "").trim();
                  if (!reply) return;
                  onReply(review.id, reply);
                  setReplies((previous) => ({ ...previous, [review.id]: "" }));
                }}
                className="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white"
              >
                Reply
              </button>
            </div>
          </article>
        ))}

        {reviews.length === 0 && (
          <p className="text-sm text-gray-500">No reviews yet. Be the first!</p>
        )}
      </div>
    </section>
  );
}
