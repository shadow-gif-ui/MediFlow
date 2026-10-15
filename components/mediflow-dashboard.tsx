"use client";
import ReportsAnalytics from "@/components/reports-analytics";
import SuppliersManagement from "@/components/suppliers-management";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import AddStockForm from "@/components/add-stock-form";
import SalesBilling from "@/components/sales-billing";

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
  pharmacyName?: string;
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

  const [pharmacyName, setPharmacyName] = useState("My Pharmacy");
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

      setPharmacyName(data.pharmacyName || "My Pharmacy");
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
        classes: "bg-red-100 text-red-700",
      };
    }

    if (stock <= 0) {
      return {
        label: "Out of stock",
        classes: "bg-gray-100 text-gray-700",
      };
    }

    if (stock <= medicine.reorder_level) {
      return {
        label: "Low stock",
        classes: "bg-amber-100 text-amber-800",
      };
    }

    if (medicine.expiringSoon) {
      return {
        label: "Expiring soon",
        classes: "bg-orange-100 text-orange-800",
      };
    }

    return {
      label: "In stock",
      classes: "bg-green-100 text-green-700",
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

  const renderInventoryTable = () => (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full min-w-[850px] text-left text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="px-4 py-3 font-medium">Medicine</th>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 font-medium">Selling price</th>
            <th className="px-4 py-3 font-medium">Usable stock</th>
            <th className="px-4 py-3 font-medium">Next expiry</th>
            <th className="px-4 py-3 font-medium">Status</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {filteredInventory.map((medicine) => {
            const status = getStockStatus(medicine);

            return (
              <tr key={medicine.id} className="hover:bg-gray-50">
                <td className="px-4 py-4">
                  <div className="font-medium text-gray-900">
                    {medicine.name}
                  </div>
                  {medicine.generic_name && (
                    <div className="mt-1 text-xs text-gray-500">
                      {medicine.generic_name}
                    </div>
                  )}
                </td>

                <td className="px-4 py-4 text-gray-600">
                  {medicine.category || "General"}
                </td>

                <td className="px-4 py-4 text-gray-900">
                  ₹{Number(medicine.selling_price).toFixed(2)}
                </td>

                <td className="px-4 py-4">
                  <span className="font-medium text-gray-900">
                    {getStock(medicine)}
                  </span>

                  {Number(medicine.expiredStock ?? 0) > 0 && (
                    <div className="mt-1 text-xs text-red-600">
                      {medicine.expiredStock} expired units
                    </div>
                  )}
                </td>

                <td className="px-4 py-4 text-gray-600">
                  {formatDate(medicine.nextExpiryDate)}
                </td>

                <td className="px-4 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${status.classes}`}
                  >
                    {status.label}
                  </span>
                </td>
              </tr>
            );
          })}

          {!loading && filteredInventory.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                {search
                  ? "No medicines match your search."
                  : "No medicines added yet. Add a medicine to get started."}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  const navItems = [
    "Dashboard",
    "Inventory",
    "Sales & Billing",
    "Suppliers",
    "Reports",
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-gray-200 bg-white lg:block">
        <div className="border-b border-gray-200 px-6 py-5">
          <div className="text-xl font-bold text-blue-700">MediFlow</div>
          <div className="mt-1 text-xs text-gray-500">
            AI-powered pharmacy management
          </div>
        </div>

        <nav className="space-y-1 p-4">
          {navItems.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setActivePage(item)}
              className={`w-full rounded-lg px-4 py-3 text-left text-sm font-medium transition ${
                activePage === item
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-gray-200 p-4 text-xs text-gray-500">
          Pharmacy workspace
        </div>
      </aside>

      <main className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-5 py-4 sm:px-8">
          <div>
            <h1 className="text-lg font-semibold">{activePage}</h1>
            <p className="text-sm text-gray-500">{pharmacyName}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadInventory()}
              disabled={loading}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>

            <button
              type="button"
              onClick={() => {
                setMedicineError("");
                setShowAddMedicine(true);
              }}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              + Add medicine
            </button>
          </div>
        </header>

        <div className="space-y-6 p-5 sm:p-8">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
              <button
                type="button"
                onClick={() => void loadInventory()}
                className="ml-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {activePage === "Dashboard" && (
            <>
              <div>
                <h2 className="text-2xl font-bold">Good to see you</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Here is your pharmacy inventory overview.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
              </div>

              <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">Inventory overview</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Current usable stock and expiry information.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActivePage("Inventory")}
                    className="text-sm font-medium text-blue-700 hover:underline"
                  >
                    View inventory →
                  </button>
                </div>

                {loading ? (
                  <p className="py-8 text-center text-sm text-gray-500">
                    Loading inventory...
                  </p>
                ) : (
                  renderInventoryTable()
                )}
              </section>

              <section className="rounded-xl border border-dashed border-blue-200 bg-blue-50/50 p-5">
                <h3 className="font-semibold text-blue-900">
                  AI demand forecasting
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Demand prediction and automatic restocking recommendations
                  are planned for a future implementation. They are not active
                  yet.
                </p>
              </section>
            </>
          )}

          {activePage === "Inventory" && (
            <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">Medicine inventory</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Search medicines, review expiry information, and add stock.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMedicineError("");
                    setShowAddMedicine(true);
                  }}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  + Add medicine
                </button>
              </div>

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by medicine, generic name, or category..."
                className="mb-5 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              {loading ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  Loading inventory...
                </p>
              ) : (
                renderInventoryTable()
              )}

              <div className="mt-8 border-t border-gray-200 pt-6">
                <h3 className="mb-1 text-lg font-semibold">Add stock batch</h3>
                <p className="mb-4 text-sm text-gray-500">
                  Record a new batch with its quantity and expiry date.
                </p>

                <AddStockForm
                  medicines={inventory.map((medicine) => ({
                    id: medicine.id,
                    name: medicine.name,
                  }))}
                  onSaved={loadInventory}
                />
              </div>
            </section>
          )}

        

          {activePage === "Suppliers" && <SuppliersManagement />}
          {activePage === "Reports" && <ReportsAnalytics />}

          {activePage === "Sales & Billing" && <SalesBilling />}
        </div>
      </main>

      {showAddMedicine && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowAddMedicine(false);
            }
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Add a medicine</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter the medicine catalogue details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddMedicine(false)}
                className="rounded-lg px-3 py-1 text-xl text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={addMedicine} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Medicine name *
                </label>
                <input
                  required
                  maxLength={150}
                  value={medicineName}
                  onChange={(event) => setMedicineName(event.target.value)}
                  placeholder="e.g. Paracetamol 500 mg"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Generic name
                </label>
                <input
                  maxLength={150}
                  value={genericName}
                  onChange={(event) => setGenericName(event.target.value)}
                  placeholder="e.g. Paracetamol"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Category
                </label>
                <input
                  maxLength={100}
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  placeholder="e.g. Pain relief"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Selling price (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={sellingPrice}
                    onChange={(event) => setSellingPrice(event.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Reorder level *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={reorderLevel}
                    onChange={(event) => setReorderLevel(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {medicineError && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {medicineError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMedicine(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingMedicine}
                  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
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
  const accents = {
    blue: "border-l-blue-500",
    amber: "border-l-amber-500",
    orange: "border-l-orange-500",
    red: "border-l-red-500",
  };

  return (
    <div
      className={`rounded-xl border border-gray-200 border-l-4 ${accents[accent]} bg-white p-5 shadow-sm`}
    >
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-3 text-3xl font-bold text-gray-900">{value}</p>
      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}

function PlaceholderSection({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-8">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-2 text-sm text-gray-600">{description}</p>
    </section>
  );
}
