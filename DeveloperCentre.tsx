
import React from "react";
import DeveloperAppForm, {
  DeveloperAppSubmission,
} from "./DeveloperAppForm";
import DeveloperAnalytics from "./DeveloperAnalytics";

interface Props {
  downloads: number;
  appViews: number;
  sales: number;
  rating: number;
  onSubmitApp: (app: DeveloperAppSubmission) => void;
}

export default function DeveloperCentre({
  downloads,
  appViews,
  sales,
  rating,
  onSubmitApp,
}: Props) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4">
      <header>
        <p className="font-semibold tracking-widest text-blue-600">BRITUME</p>
        <h1 className="text-3xl font-bold">Developer Centre</h1>
        <p className="text-sm text-gray-500">
          Publish, manage and monitor your applications.
        </p>
      </header>

      <DeveloperAnalytics
        downloads={downloads}
        appViews={appViews}
        sales={sales}
        rating={rating}
      />

      <DeveloperAppForm onSubmit={onSubmitApp} />
    </main>
  );
}
