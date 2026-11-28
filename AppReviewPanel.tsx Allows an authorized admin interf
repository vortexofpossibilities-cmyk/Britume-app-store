
import React from "react";

export interface AppSubmission {
  id: string;
  name: string;
  developer: string;
  category: string;
  submittedAt: string;
}

interface AppReviewPanelProps {
  submissions: AppSubmission[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export default function AppReviewPanel({
  submissions,
  onApprove,
  onReject,
}: AppReviewPanelProps) {
  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="mb-4 text-xl font-bold">
        App Review Centre
      </h2>

      {submissions.length === 0 ? (
        <p className="text-sm text-gray-500">
          No applications are waiting for review.
        </p>
      ) : (
        <div className="space-y-4">
          {submissions.map((app) => (
            <article
              key={app.id}
              className="rounded-xl border p-4"
            >
              <h3 className="font-bold">{app.name}</h3>

              <p className="text-sm text-gray-500">
                Developer: {app.developer}
              </p>

              <p className="text-sm text-gray-500">
                Category: {app.category}
              </p>

              <p className="text-xs text-gray-400">
                Submitted: {app.submittedAt}
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => onApprove(app.id)}
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Approve
                </button>

                <button
                  type="button"
                  onClick={() => onReject(app.id)}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
