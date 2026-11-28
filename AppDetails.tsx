
import React from "react";

interface AppDownloadProps {
  downloadUrl?: string;
  appName: string;
}

export default function AppDownload({
  downloadUrl,
  appName,
}: AppDownloadProps) {
  if (!downloadUrl) {
    return (
      <button
        type="button"
        disabled
        className="rounded-xl bg-gray-200 px-5 py-2 text-sm text-gray-500"
        title="The developer has not uploaded a download file"
      >
        Not available
      </button>
    );
  }

  return (
    <a
      href={downloadUrl}
      download
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Download ${appName}`}
      className="inline-block rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
    >
      Download
    </a>
  );
}
