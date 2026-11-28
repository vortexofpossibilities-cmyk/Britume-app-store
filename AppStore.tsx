
import React, { useMemo, useState } from "react";
import AppSearch from "./AppSearch";
import AppCategories from "./AppCategories";
import AppDetails, { StoreApp } from "./AppDetails";
import AppDownload from "./AppDownload";

const demoApps: StoreApp[] = [
  {
    id: "1",
    name: "Britume Learning",
    developer: "BRITUME",
    category: "Education",
    description: "A demonstration learning application for the BRITUME marketplace.",
    version: "1.0.0",
  },
  {
    id: "2",
    name: "Britume Games",
    developer: "BRITUME",
    category: "Games",
    description: "Discover games through the BRITUME app marketplace.",
    version: "1.0.0",
  },
  {
    id: "3",
    name: "Britume Business",
    developer: "BRITUME",
    category: "Business",
    description: "A demonstration business application.",
    version: "1.0.0",
  },
  {
    id: "4",
    name: "Britume Media",
    developer: "BRITUME",
    category: "Entertainment",
    description: "A demonstration entertainment application.",
    version: "1.0.0",
  },
];

interface AppStoreProps {
  apps?: StoreApp[];
}

export default function AppStore({
  apps = demoApps,
}: AppStoreProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedApp, setSelectedApp] = useState<StoreApp | null>(null);

  const filteredApps = useMemo(() => {
    return apps.filter((app) => {
      const matchesSearch =
        app.name.toLowerCase().includes(search.toLowerCase()) ||
        app.developer.toLowerCase().includes(search.toLowerCase()) ||
        app.description.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || app.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [apps, search, category]);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4">
      <header>
        <p className="text-sm font-semibold tracking-widest text-blue-600">
          BRITUME
        </p>
        <h1 className="text-3xl font-bold text-gray-900">
          App Store
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Discover apps. Explore possibilities.
        </p>
      </header>

      <AppSearch value={search} onChange={setSearch} />

      <section>
        <h2 className="font-semibold text-gray-900">
          Browse categories
        </h2>
        <AppCategories
          selected={category}
          onSelect={setCategory}
        />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Explore apps</h2>
          <span className="text-sm text-gray-500">
            {filteredApps.length} apps
          </span>
        </div>

        {filteredApps.length === 0 ? (
          <p className="rounded-xl bg-gray-50 p-6 text-center text-gray-500">
            No apps found. Try another search.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredApps.map((app) => (
              <article
                key={app.id}
                className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setSelectedApp(app)}
                  className="flex w-full items-center gap-3 text-left"
                >
                  {app.icon ? (
                    <img
                      src={app.icon}
                      alt=""
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-100 text-2xl">
                      📱
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-gray-900">
                      {app.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {app.developer}
                    </p>
                    <p className="text-xs text-gray-400">
                      {app.category}
                    </p>
                  </div>
                </button>

                <p className="mt-3 line-clamp-2 text-sm text-gray-600">
                  {app.description}
                </p>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedApp(app)}
                    className="text-sm font-semibold text-blue-600"
                  >
                    App details
                  </button>

                  <AppDownload
                    downloadUrl={app.downloadUrl}
                    appName={app.name}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <AppDetails
        app={selectedApp}
        onClose={() => setSelectedApp(null)}
      />
    </main>
  );
}
