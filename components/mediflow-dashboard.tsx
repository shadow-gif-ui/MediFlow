
"use client";
import UserProfileMenu from "@/components/user-profile-menu";
import ReportsAnalytics from "@/components/reports-analytics";
import SuppliersManagement from "@/components/suppliers-management";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import AddStockForm from "@/components/add-stock-form";
import SalesBilling from "@/components/sales-billing";
import BatchesAlerts from "@/components/batches-alerts";
import TeamManagement from "@/components/team-management";

type Medicine = {
  id: string;
  name: string;
  generic_name?: string | null;
  category?: string | null;
  selling_price: number;
  reorder_level: number;
  stock?: number;
  quantity?: number;
  status?: string;
  expiredStock?: number;
  expiringSoon?: boolean;
  nextExpiryDate?: string | null;
};

type Summary = {
  totalMedicines: number;
  lowStock: number;
  expiringSoon: number;
  expiredMedicines: number;
  expiredUnits: number;
};

type DashboardData = {
  inventory?: Medicine[];
  summary?: Partial<Summary>;
  error?: string;
};

export default function MediFlowDashboard() {
  const [inventory, setInventory] = useState<Medicine[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalMedicines: 0,
    lowStock: 0,
    expiringSoon: 0,
    expiredMedicines: 0,
    expiredUnits: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activePage, setActivePage] = useState("Dashboard");
  const [showAddMedicine, setShowAddMedicine] = useState(false);
  const [savingMedicine, setSavingMedicine] = useState(false);
  const [medicineError, setMedicineError] = useState("");
  const [medicineName, setMedicineName] = useState("");
  const [genericName, setGenericName] = useState("");
  const [category, setCategory] = useState("General");
  const [sellingPrice, setSellingPrice] = useState("");
  const [reorderLevel, setReorderLevel] = useState("10");

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/dashboard-data", {
        cache: "no-store",
      });

      const data: DashboardData = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load pharmacy data.");
      }

      setInventory(Array.isArray(data.inventory) ? data.inventory : []);

      setSummary({
        totalMedicines: Number(data.summary?.totalMedicines ?? 0),
        lowStock: Number(data.summary?.lowStock ?? 0),
        expiringSoon: Number(data.summary?.expiringSoon ?? 0),
        expiredMedicines: Number(data.summary?.expiredMedicines ?? 0),
        expiredUnits: Number(data.summary?.expiredUnits ?? 0),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading inventory."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const getStock = (medicine: Medicine) =>
    Number(medicine.stock ?? medicine.quantity ?? 0);

  const getStockStatus = (medicine: Medicine) => {
    const stock = getStock(medicine);
    const expiredStock = Number(medicine.expiredStock ?? 0);

    if (stock <= 0 && expiredStock > 0) {
      return {
        label: "Expired stock",
        classes: "bg-red-50 text-red-700 ring-red-600/20",
        dot: "bg-red-500",
      };
    }

    if (stock <= 0) {
      return {
        label: "Out of stock",
        classes: "bg-gray-100 text-gray-700 ring-gray-500/20",
        dot: "bg-gray-500",
      };
    }

    if (stock <= medicine.reorder_level) {
      return {
        label: "Low stock",
        classes: "bg-amber-50 text-amber-800 ring-amber-600/20",
        dot: "bg-amber-500",
      };
    }

    if (medicine.expiringSoon) {
      return {
        label: "Expiring soon",
        classes: "bg-orange-50 text-orange-800 ring-orange-600/20",
        dot: "bg-orange-500",
      };
    }

    return {
      label: "In stock",
      classes: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      dot: "bg-emerald-500",
    };
  };

  const filteredInventory = inventory.filter((medicine) => {
    const query = search.toLowerCase().trim();

    return (
      medicine.name.toLowerCase().includes(query) ||
      (medicine.generic_name ?? "").toLowerCase().includes(query) ||
      (medicine.category ?? "").toLowerCase().includes(query)
    );
  });

  const addMedicine = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMedicineError("");

    const parsedPrice = Number(sellingPrice);
    const parsedReorderLevel = Number(reorderLevel);

    if (!medicineName.trim()) {
      setMedicineError("Please enter the medicine name.");
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setMedicineError("Enter a valid selling price.");
      return;
    }

    if (
      !Number.isSafeInteger(parsedReorderLevel) ||
      parsedReorderLevel < 0
    ) {
      setMedicineError("Reorder level must be a whole number of 0 or more.");
      return;
    }

    setSavingMedicine(true);

    try {
      const response = await fetch("/api/medicines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: medicineName.trim(),
          generic_name: genericName.trim() || null,
          category: category.trim() || "General",
          selling_price: parsedPrice,
          reorder_level: parsedReorderLevel,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to add medicine.");
      }

      setMedicineName("");
      setGenericName("");
      setCategory("General");
      setSellingPrice("");
      setReorderLevel("10");
      setShowAddMedicine(false);

      await loadInventory();
    } catch (err) {
      setMedicineError(
        err instanceof Error ? err.message : "Unable to add medicine."
      );
    } finally {
      setSavingMedicine(false);
    }
  };

  const formatDate = (date: string | null | undefined) => {
    if (!date) return "—";

    const parsed = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatPrice = (price: number) =>
    `₹${Number(price).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const renderInventoryTable = () => (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/70 px-4 py-3 sm:px-5">
        <div>
          <p className="text-sm font-semibold text-gray-800">
            Medicine catalogue
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            {filteredInventory.length}{" "}
            {filteredInventory.length === 1 ? "medicine" : "medicines"}
            {search.trim() ? " found" : " in your inventory"}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Live inventory data
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-white text-xs uppercase tracking-wider text-gray-500">
              <th scope="col" className="px-5 py-4 font-semibold">
                Medicine
              </th>
              <th scope="col" className="px-4 py-4 font-semibold">
                Category
              </th>
              <th scope="col" className="px-4 py-4 font-semibold">
                Selling price
              </th>
              <th scope="col" className="px-4 py-4 font-semibold">
                Usable stock
              </th>
              <th scope="col" className="px-4 py-4 font-semibold">
                Next expiry
              </th>
              <th scope="col" className="px-5 py-4 font-semibold">
                Status
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {filteredInventory.map((medicine) => {
              const status = getStockStatus(medicine);
              const stock = getStock(medicine);
              const expiredStock = Number(medicine.expiredStock ?? 0);
              const lowStock =
                stock > 0 && stock <= medicine.reorder_level;

              return (
                <tr
                  key={medicine.id}
                  className="group transition-colors hover:bg-blue-50/40"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-sm font-bold uppercase text-blue-700 transition-colors group-hover:bg-blue-100">
                        {medicine.name.trim().charAt(0) || "M"}
                      </div>

                      <div className="min-w-0">
                        <p className="max-w-[230px] truncate font-semibold text-gray-900">
                          {medicine.name}
                        </p>
                        <p className="mt-1 max-w-[230px] truncate text-xs text-gray-500">
                          {medicine.generic_name || "Generic name not specified"}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <span className="inline-flex max-w-[150px] truncate rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-600">
                      {medicine.category || "General"}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <span className="font-semibold tabular-nums text-gray-900">
                      {formatPrice(medicine.selling_price)}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-base font-bold tabular-nums ${
                          stock <= 0
                            ? "text-red-600"
                            : lowStock
                              ? "text-amber-700"
                              : "text-gray-900"
                        }`}
                      >
                        {stock.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-gray-400">units</span>
                    </div>

                    {expiredStock > 0 && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {expiredStock.toLocaleString("en-IN")} expired{" "}
                        {expiredStock === 1 ? "unit" : "units"}
                      </p>
                    )}

                    {lowStock && (
                      <p className="mt-1 text-xs text-amber-700">
                        Reorder at {medicine.reorder_level}
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-4">
                    <span className="whitespace-nowrap font-medium text-gray-700">
                      {formatDate(medicine.nextExpiryDate)}
                    </span>
                    {medicine.expiringSoon && (
                      <p className="mt-1 text-xs font-medium text-orange-700">
                        Near expiry
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold ring-1 ring-inset ${status.classes}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${status.dot}`}
                      />
                      {status.label}
                    </span>
                  </td>
                </tr>
              );
            })}

            {!loading && filteredInventory.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-14 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
                    <svg
                      className="h-7 w-7"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21"
                      />
                    </svg>
                  </div>

                  <h3 className="mt-4 text-sm font-semibold text-gray-900">
                    {search.trim()
                      ? "No matching medicines"
                      : "Your inventory is empty"}
                  </h3>

                  <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-gray-500">
                    {search.trim()
                      ? "Try another medicine name, generic name, or category."
                      : "Add a medicine to your catalogue to start managing stock and expiry dates."}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredInventory.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/60 px-5 py-3">
          <p className="text-xs text-gray-500">
            Showing {filteredInventory.length} of {inventory.length} medicines
          </p>
          <p className="text-xs text-gray-400">
            Stock excludes expired units
          </p>
        </div>
      )}
    </div>
  );

  const navItems = [
    "Dashboard",
    "Inventory",
    "Batches & Alerts",
    "Sales & Billing",
    "Suppliers",
    "Reports",
    "Team",
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-gray-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-gray-200 bg-white lg:block">
        <div className="border-b border-gray-100 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white shadow-sm">
              M
            </div>
            <div>
              <div className="text-xl font-bold tracking-tight text-gray-900">
                Medi<span className="text-blue-600">Flow</span>
              </div>
              <div className="mt-0.5 text-xs text-gray-500">
                Pharmacy management
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 pt-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activePage === item;

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setActivePage(item)}
                  aria-current={active ? "page" : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm font-medium transition-all ${
                    active
                      ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  <span>{item}</span>
                  {active && (
                    <span className="h-2 w-2 rounded-full bg-blue-600" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 border-t border-gray-100 p-5">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-gray-700">
              MediFlow workspace
            </p>
            <p className="mt-1 text-xs leading-5 text-gray-500">
              Manage inventory, sales and suppliers in one place.
            </p>
          </div>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 border-b border-gray-200/80 bg-white/95 px-5 py-4 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-blue-600">
              Pharmacy workspace
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-gray-900">
              {activePage}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => void loadInventory()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20 7v5h-5M4 17v-5h5"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"
              />
            </svg>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
          <UserProfileMenu />
        </header>

        <div className="space-y-7 p-5 sm:p-8">
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void loadInventory()}
                className="font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          )}

          {activePage === "Dashboard" && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-blue-600">
                    Overview
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                    Good to see you
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Here is your pharmacy inventory overview.
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
                  <p className="text-xs text-gray-500">Catalogue size</p>
                  <p className="mt-1 text-lg font-bold text-gray-900">
                    {summary.totalMedicines.toLocaleString("en-IN")} medicines
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {loading && inventory.length === 0 ? (
                  <>
                    {[
                      "Total medicines",
                      "Low stock",
                      "Expiring soon",
                      "Medicines with expired stock",
                      "Expired units",
                    ].map((title) => (
                      <div
                        key={title}
                        className="animate-pulse rounded-2xl border border-gray-200 bg-white p-6"
                      >
                        <div className="h-4 w-32 rounded bg-gray-100" />
                        <div className="mt-5 h-9 w-20 rounded bg-gray-100" />
                        <div className="mt-5 h-3 w-4/5 rounded bg-gray-100" />
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <SummaryCard
                      title="Total medicines"
                      value={summary.totalMedicines}
                      description="Medicines in your catalogue"
                      accent="blue"
                    />
                    <SummaryCard
                      title="Low stock"
                      value={summary.lowStock}
                      description="Medicines at or below reorder level"
                      accent="amber"
                    />
                    <SummaryCard
                      title="Expiring soon"
                      value={summary.expiringSoon}
                      description="Medicines with stock expiring within 30 days"
                      accent="orange"
                    />
                    <SummaryCard
                      title="Medicines with expired stock"
                      value={summary.expiredMedicines}
                      description="Medicines containing expired batches"
                      accent="red"
                    />
                    <SummaryCard
                      title="Expired units"
                      value={summary.expiredUnits}
                      description="Units in expired batches"
                      accent="red"
                    />
                  </>
                )}
              </div>

              <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      Inventory overview
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Current usable stock and expiry information.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActivePage("Inventory")}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                  >
                    View inventory →
                  </button>
                </div>

                <div className="p-4 sm:p-6">
                  {loading ? (
                    <p className="py-8 text-center text-sm text-gray-500">
                      Loading inventory...
                    </p>
                  ) : (
                    renderInventoryTable()
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 sm:p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <svg
                      className="h-6 w-6"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 3v3m0 12v3M3 12h3m12 0h3M5.64 5.64l2.12 2.12m8.48 8.48 2.12 2.12m0-12.72-2.12 2.12m-8.48 8.48-2.12 2.12"
                      />
                      <circle cx="12" cy="12" r="4" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">
                      AI demand forecasting
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-gray-600">
                      Demand prediction and automatic restocking recommendations
                      are planned for a future implementation. They are not
                      active yet.
                    </p>
                    <span className="mt-3 inline-flex rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700">
                      Planned feature
                    </span>
                  </div>
                </div>
              </section>
            </>
          )}

          {activePage === "Inventory" && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      Medicine inventory
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-gray-500">
                      Search medicines, review expiry information, and manage
                      your catalogue.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMedicineError("");
                      setShowAddMedicine(true);
                    }}
                    className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    + Add medicine
                  </button>
                </div>

                <label htmlFor="inventory-search" className="sr-only">
                  Search medicine inventory
                </label>
                <input
                  id="inventory-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by medicine, generic name, or category..."
                  className="mb-5 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />

                {loading ? (
                  <p className="py-8 text-center text-sm text-gray-500">
                    Loading inventory...
                  </p>
                ) : (
                  renderInventoryTable()
                )}
              </div>

              <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5">
                  <h3 className="text-lg font-bold text-gray-900">
                    Add stock batch
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-gray-500">
                    Record a new batch with its quantity and expiry date.
                  </p>
                </div>

                <AddStockForm
                  medicines={inventory.map((medicine) => ({
                    id: medicine.id,
                    name: medicine.name,
                  }))}
                  onSaved={loadInventory}
                />
              </section>
            </section>
          )}

          {activePage === "Suppliers" && <SuppliersManagement />}
          {activePage === "Batches & Alerts" && <BatchesAlerts />}
          {activePage === "Team" && <TeamManagement />}
          {activePage === "Reports" && <ReportsAnalytics />}
          {activePage === "Sales & Billing" && <SalesBilling />}
        </div>
      </main>

      {showAddMedicine && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowAddMedicine(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-medicine-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Medicine catalogue
                </p>
                <h2
                  id="add-medicine-title"
                  className="mt-1 text-xl font-bold text-gray-900"
                >
                  Add a medicine
                </h2>
                <p className="mt-1 text-sm leading-6 text-gray-500">
                  Enter the medicine catalogue details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddMedicine(false)}
                className="rounded-lg px-3 py-1 text-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={addMedicine} className="space-y-4">
              <div>
                <label
                  htmlFor="medicine-name"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Medicine name *
                </label>
                <input
                  id="medicine-name"
                  required
                  maxLength={150}
                  value={medicineName}
                  onChange={(event) => setMedicineName(event.target.value)}
                  placeholder="e.g. Paracetamol 500 mg"
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label
                  htmlFor="generic-name"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Generic name
                </label>
                <input
                  id="generic-name"
                  maxLength={150}
                  value={genericName}
                  onChange={(event) => setGenericName(event.target.value)}
                  placeholder="e.g. Paracetamol"
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label
                  htmlFor="medicine-category"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Category
                </label>
                <input
                  id="medicine-category"
                  maxLength={100}
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  placeholder="e.g. Pain relief"
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="selling-price"
                    className="mb-1.5 block text-sm font-medium text-gray-700"
                  >
                    Selling price (₹) *
                  </label>
                  <input
                    id="selling-price"
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={sellingPrice}
                    onChange={(event) => setSellingPrice(event.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reorder-level"
                    className="mb-1.5 block text-sm font-medium text-gray-700"
                  >
                    Reorder level *
                  </label>
                  <input
                    id="reorder-level"
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={reorderLevel}
                    onChange={(event) => setReorderLevel(event.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />
                </div>
              </div>

              {medicineError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
                >
                  {medicineError}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowAddMedicine(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingMedicine}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingMedicine ? "Saving..." : "Save medicine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
  accent,
}: {
  title: string;
  value: number;
  description: string;
  accent: "blue" | "amber" | "orange" | "red";
}) {
  const styles = {
    blue: {
      icon: "bg-blue-50 text-blue-700",
      bar: "bg-blue-500",
      symbol: "Rx",
    },
    amber: {
      icon: "bg-amber-50 text-amber-700",
      bar: "bg-amber-500",
      symbol: "!",
    },
    orange: {
      icon: "bg-orange-50 text-orange-700",
      bar: "bg-orange-500",
      symbol: "◷",
    },
    red: {
      icon: "bg-red-50 text-red-700",
      bar: "bg-red-500",
      symbol: "!",
    },
  };

  const style = styles[accent];

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-gray-300 hover:shadow-md sm:p-6">
      <div className={`absolute inset-x-0 top-0 h-1 ${style.bar}`} />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium leading-5 text-gray-500">
            {title}
          </p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            {value.toLocaleString("en-IN")}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${style.icon}`}
          aria-hidden="true"
        >
          {style.symbol}
        </div>
      </div>

      <div className="mt-5 border-t border-gray-100 pt-3">
        <p className="text-xs leading-5 text-gray-500">{description}</p>
      </div>
    </div>
  );
}
