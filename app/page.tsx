
"use client";

import { useState } from "react";

const medicines = [
  { name: "Paracetamol 500mg", category: "Pain Relief", stock: 120, price: 25, expiry: "2027-06-15", status: "In Stock" },
  { name: "Amoxicillin 250mg", category: "Antibiotic", stock: 8, price: 85, expiry: "2027-01-20", status: "Low Stock" },
  { name: "Cetirizine 10mg", category: "Allergy", stock: 45, price: 18, expiry: "2026-11-05", status: "In Stock" },
  { name: "Vitamin C 500mg", category: "Supplement", stock: 5, price: 60, expiry: "2026-10-25", status: "Low Stock" },
  { name: "ORS Sachets", category: "Hydration", stock: 64, price: 22, expiry: "2026-10-20", status: "Expiring Soon" },
];

const navItems = [
  "Dashboard",
  "Inventory",
  "Sales & Billing",
  "Medicine Requests",
  "Suppliers",
  "Reports",
];

export default function Home() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");

  const filteredMedicines = medicines.filter((medicine) =>
    medicine.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="w-full bg-slate-950 p-5 text-white md:min-h-screen md:w-64 md:shrink-0">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-500 text-2xl font-bold">
            M
          </div>
          <div>
            <h1 className="text-xl font-bold">MediFlow</h1>
            <p className="text-xs text-slate-400">Smart Pharmacy</p>
          </div>
        </div>

        <p className="mb-3 text-xs uppercase tracking-widest text-slate-500">
          Workspace
        </p>
        <nav className="flex flex-wrap gap-2 md:flex-col">
          {navItems.map((item) => (
            <button
              key={item}
              onClick={() => setActivePage(item)}
              className={`rounded-lg px-4 py-3 text-left text-sm transition ${
                activePage === item
                  ? "bg-emerald-500 font-semibold text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="mt-8 rounded-xl border border-slate-800 p-4">
          <p className="text-sm font-semibold">AI Assistant</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Demand forecasting and smart restock suggestions are planned next.
          </p>
        </div>
      </aside>

      <section className="min-w-0 flex-1 p-5 md:p-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Pharmacy Management</p>
            <h2 className="mt-1 text-2xl font-bold md:text-3xl">
              {activePage}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Welcome back! Here is your pharmacy overview.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />
            Demo workspace
          </div>
        </header>

        {activePage === "Dashboard" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Total Medicines", value: "248", note: "Sample inventory" },
                { label: "Low Stock Items", value: "12", note: "Needs review" },
                { label: "Expiring Soon", value: "8", note: "Check expiry dates" },
                { label: "Today's Sales", value: "₹12,450", note: "Demo sales figure" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm text-slate-500">{stat.label}</p>
                  <p className="mt-3 text-3xl font-bold">{stat.value}</p>
                  <p className="mt-2 text-xs text-slate-500">{stat.note}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">Medicine Inventory</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Search and review sample stock
                    </p>
                  </div>
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search medicines..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500 sm:w-56"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500">
                        <th className="pb-3 pr-4 font-medium">Medicine</th>
                        <th className="pb-3 pr-4 font-medium">Stock</th>
                        <th className="pb-3 pr-4 font-medium">Price</th>
                        <th className="pb-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMedicines.map((medicine) => (
                        <tr
                          key={medicine.name}
                          className="border-b border-slate-100 last:border-0"
                        >
                          <td className="py-4 pr-4">
                            <p className="font-semibold">{medicine.name}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {medicine.category}
                            </p>
                          </td>
                          <td className="py-4 pr-4">{medicine.stock}</td>
                          <td className="py-4 pr-4">₹{medicine.price}</td>
                          <td className="py-4">
                            <span
                              className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                                medicine.status === "In Stock"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : medicine.status === "Low Stock"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-red-50 text-red-700"
                              }`}
                            >
                              {medicine.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredMedicines.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-500">
                      No medicines match your search.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="text-lg font-bold">Inventory Alerts</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Sample alerts for demonstration
                  </p>
                  <div className="mt-5 space-y-4">
                    <div className="rounded-xl bg-amber-50 p-4">
                      <p className="font-semibold text-amber-800">Low stock</p>
                      <p className="mt-1 text-sm text-amber-700">
                        Amoxicillin and Vitamin C need replenishment.
                      </p>
                    </div>
                    <div className="rounded-xl bg-red-50 p-4">
                      <p className="font-semibold text-red-800">Expiry warning</p>
                      <p className="mt-1 text-sm text-red-700">
                        Review batches approaching their expiry dates.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-emerald-600 p-5 text-white shadow-sm">
                  <p className="text-sm font-medium text-emerald-100">
                    MediFlow Intelligence
                  </p>
                  <h3 className="mt-2 text-xl font-bold">
                    Smarter stock planning
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-emerald-50">
                    The future forecasting module will use historical sales to
                    estimate demand and recommend restocking.
                  </p>
                  <div className="mt-4 inline-flex rounded-lg bg-white/15 px-3 py-2 text-sm">
                    Forecasting: Coming next
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h3 className="text-xl font-bold">{activePage}</h3>
            <p className="mt-2 text-slate-500">
              This section is part of the MediFlow prototype. Its working
              features will be implemented in the next development steps.
            </p>
            <button
              onClick={() => setActivePage("Dashboard")}
              className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Back to Dashboard
            </button>
          </div>
        )}

        <footer className="mt-8 text-center text-xs text-slate-400">
          MediFlow • Pharmacy management prototype • Sample data only
        </footer>
      </section>
    </main>
  );
}
