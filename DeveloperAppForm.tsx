
import React, { useState } from "react";

export interface DeveloperAppSubmission {
  name: string;
  category: string;
  description: string;
  version: string;
  downloadUrl: string;
}

interface Props {
  onSubmit: (app: DeveloperAppSubmission) => void;
}

export default function DeveloperAppForm({ onSubmit }: Props) {
  const [form, setForm] = useState<DeveloperAppSubmission>({
    name: "",
    category: "Education",
    description: "",
    version: "1.0.0",
    downloadUrl: "",
  });

  const [message, setMessage] = useState("");

  function update<K extends keyof DeveloperAppSubmission>(
    field: K,
    value: DeveloperAppSubmission[K]
  ) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim() || !form.description.trim() || !form.version.trim()) {
      setMessage("Please complete the required fields.");
      return;
    }

    onSubmit(form);
    setMessage("Submission sent for review.");
    setForm({
      name: "",
      category: "Education",
      description: "",
      version: "1.0.0",
      downloadUrl: "",
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-white p-5">
      <h2 className="text-xl font-bold">Submit an application</h2>

      <label className="block text-sm font-medium">
        App name
        <input
          required
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          className="mt-1 w-full rounded-xl border p-3"
          placeholder="Your app name"
        />
      </label>

      <label className="block text-sm font-medium">
        Category
        <select
          value={form.category}
          onChange={(e) => update("category", e.target.value)}
          className="mt-1 w-full rounded-xl border p-3"
        >
          {["Education", "Games", "Business", "Entertainment", "Productivity", "Lifestyle", "Technology"].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Description
        <textarea
          required
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          className="mt-1 w-full rounded-xl border p-3"
          rows={4}
          placeholder="Describe what your app does"
        />
      </label>

      <label className="block text-sm font-medium">
        Version
        <input
          required
          value={form.version}
          onChange={(e) => update("version", e.target.value)}
          className="mt-1 w-full rounded-xl border p-3"
          placeholder="1.0.0"
        />
      </label>

      <label className="block text-sm font-medium">
        Download URL (optional)
        <input
          type="url"
          value={form.downloadUrl}
          onChange={(e) => update("downloadUrl", e.target.value)}
          className="mt-1 w-full rounded-xl border p-3"
          placeholder="https://example.com/app.apk"
        />
      </label>

      <button className="w-full rounded-xl bg-blue-600 p-3 font-semibold text-white">
        Submit for review
      </button>

      {message && <p role="status" className="text-sm text-blue-700">{message}</p>}
      <p className="text-xs text-gray-500">
        Submitting here sends data to the supplied callback. Actual publishing requires server-side review.
      </p>
    </form>
  );
}
