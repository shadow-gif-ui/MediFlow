
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import AddStockForm from "@/components/add-stock-form";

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
};

type Summary = {
  totalMedicines: number;
  lowStock: number;
  expiringSoon: number;
};

type MedicineForm = {
  name: string;
  generic_name: string;
  category: string;
  manufacturer: string;
  barcode: string;
  selling_price: string;
  reorder_level: string;
};

const emptyForm: MedicineForm = {
  name: "",
  generic_name: "",
  category: "",
  manufacturer: "",
  barcode: "",
  selling_price: "",
  reorder_level: "10",
};

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "inventory", label: "Inventory", icon: "▤" },
  { id: "sales", label: "Sales & Billing", icon: "₹" },
  { id: "suppliers", label: "Suppliers", icon: "♙" },
  { id: "reports", label: "Reports", icon: "▥" },
];

export default function Home() {
  const [activePage, setActivePage] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [inventory, setInventory] = useState<Medicine[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalMedicines: 0,
    lowStock: 0,
    expiringSoon: 0,
  });

  const [pharmacyName, setPharmacyName] = useState("Your Pharmacy");
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [isMedicineModalOpen, setIsMedicineModalOpen] = useState(false);
  const [savingMedicine, setSavingMedicine] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [medicineForm, setMedicineForm] =
    useState<MedicineForm>(emptyForm);

  const loadInventory = useCallback(async () => {
    setDataError("");

    try {
      const response = await fetch("/dashboard-data", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Could not load pharmacy inventory."
        );
      }

      setInventory(Array.isArray(result.inventory) ? result.inventory : []);
      setSummary({
        totalMedicines: Number(result.summary?.totalMedicines ?? 0),
        lowStock: Number(result.summary?.lowStock ?? 0),
        expiringSoon: Number(result.summary?.expiringSoon ?? 0),
      });

      if (result.pharmacyName) {
        setPharmacyName(result.pharmacyName);
      }
    } catch (error) {
      setDataError(
        error instanceof Error
          ? error.message
          : "Something went wrong while loading inventory."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  function openAddMedicine() {
    setMedicineForm(emptyForm);
    setFormError("");
    setSuccessMessage("");
    setIsMedicineModalOpen(true);
  }

  async function handleAddMedicine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingMedicine(true);
    setFormError("");
    setSuccessMessage("");

    const sellingPrice = Number(medicineForm.selling_price);
    const reorderLevel = Number(medicineForm.reorder_level);

    if (!medicineForm.name.trim()) {
      setFormError("Please enter the medicine name.");
      setSavingMedicine(false);
      return;
    }

    if (
      medicineForm.selling_price.trim() === "" ||
      !Number.isFinite(sellingPrice) ||
      sellingPrice < 0
    ) {
      setFormError("Enter a valid selling price.");
      setSavingMedicine(false);
      return;
    }

    if (
      medicineForm.reorder_level.trim() === "" ||
      !Number.isSafeInteger(reorderLevel) ||
      reorderLevel < 0
    ) {
      setFormError("Reorder level must be a whole number of 0 or more.");
      setSavingMedicine(false);
      return;
    }

    try {
      const response = await fetch("/api/medicines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: medicineForm.name.trim(),
          generic_name: medicineForm.generic_name.trim() || null,
          category: medicineForm.category.trim() || null,
          manufacturer: medicineForm.manufacturer.trim() || null,
          barcode: medicineForm.barcode.trim() || null,
          selling_price: sellingPrice,
          reorder_level: reorderLevel,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not add medicine.");
      }

      setIsMedicineModalOpen(false);
      setMedicineForm(emptyForm);
      setSuccessMessage("Medicine added successfully.");

      await loadInventory();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not add medicine."
      );
    } finally {
      setSavingMedicine(false);
    }
  }

  function getStock(medicine: Medicine) {
    return Number(medicine.stock ?? medicine.quantity ?? 0);
  }

  function getStockStatus(medicine: Medicine) {
    const stock = getStock(medicine);

    if (stock <= 0) {
      return {
        label: "Out of stock",
        className: "bg-red-100 text-red-700",
      };
    }

    if (stock <= Number(medicine.reorder_level ?? 0)) {
      return {
        label: "Low stock",
        className: "bg-amber-100 text-amber-800",
      };
    }

    return {
      label: "In stock",
      className: "bg-emerald-100 text-emerald-700",
    };
  }

  const filteredInventory = inventory.filter((medicine) => {
    const searchTerm = search.toLowerCase().trim();

    return (
      medicine.name?.toLowerCase().includes(searchTerm) ||
      medicine.generic_name?.toLowerCase().includes(searchTerm) ||
      medicine.category?.toLowerCase().includes(searchTerm)
    );
  });

  function renderInventoryTable() {
    if (loading) {
      return (
        <div className="p-8 text-center text-gray-500">
          Loading inventory...
        </div>
      );
    }

    if (filteredInventory.length === 0) {
      return (
        <div className="p-10 text-center">
          <div className="mb-2 text-3xl">📦</div>
          <h3 className="font-semibold text-gray-800">
            {search ? "No matching medicines" : "No medicines yet"}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {search
              ? "Try searching with a different name or category."
              : "Add a medicine first, then add its stock and batch details."}
          </p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-5 py-4 font-semibold">Medicine</th>
              <th className="px-5 py-4 font-semibold">Category</th>
              <th className="px-5 py-4 font-semibold">Selling price</th>
              <th className="px-5 py-4 font-semibold">Stock</th>
              <th className="px-5 py-4 font-semibold">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {filteredInventory.map((medicine) => {
              const status = getStockStatus(medicine);

              return (
                <tr key={medicine.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4">
                    <div className="font-medium text-gray-900">
                      {medicine.name}
                    </div>
                    {medicine.generic_name && (
                      <div className="mt-1 text-xs text-gray-500">
                        {medicine.generic_name}
                      </div>
                    )}
                  </td>

                  <td className="px-5 py-4 text-gray-600">
                    {medicine.category || "—"}
                  </td>

                  <td className="px-5 py-4 font-medium text-gray-800">
                    ₹{Number(medicine.selling_price || 0).toFixed(2)}
                  </td>

                  <td className="px-5 py-4 text-gray-700">
                    {getStock(medicine)}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
                    >
                      {status.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-gray-200 bg-white md:flex md:flex-col">
          <div className="border-b border-gray-100 px-6 py-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-xl text-white">
                ✚
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">MediFlow</h1>
                <p className="text-xs text-gray-500">Pharmacy management</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 space-y-1 px-3 py-5">
            <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Workspace
            </p>

            {navigation.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActivePage(item.id);
                  setSuccessMessage("");
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                  activePage === item.id
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <span className="w-5 text-center text-lg">{item.icon}</span>
                {item.label}
                {activePage === item.id && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-emerald-600" />
                )}
              </button>
            ))}
          </nav>

          <div className="border-t border-gray-100 p-4">
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Current workspace</p>
              <p className="mt-1 truncate text-sm font-semibold">
                {pharmacyName}
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Pharmacy workspace
              </p>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-white px-5 py-4 sm:px-8">
            <div>
              <p className="text-sm text-gray-500">Welcome to MediFlow</p>
              <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                {navigation.find((item) => item.id === activePage)?.label ??
                  "Dashboard"}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold">{pharmacyName}</p>
                <p className="text-xs text-gray-500">Pharmacy workspace</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700">
                M
              </div>
            </div>
          </header>

          <div className="space-y-6 p-5 sm:p-8">
            {dataError && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <span>{dataError}</span>
                <button
                  onClick={() => void loadInventory()}
                  className="font-semibold underline"
                >
                  Try again
                </button>
              </div>
            )}

            {successMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                {successMessage}
              </div>
            )}

            {/* Dashboard */}
            {activePage === "dashboard" && (
              <>
                <div>
                  <h3 className="text-lg font-bold">Overview</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Keep track of your medicines and stock levels.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-500">
                        Total medicines
                      </p>
                      <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
                        ▤
                      </span>
                    </div>
                    <p className="mt-4 text-3xl font-bold">
                      {loading ? "—" : summary.totalMedicines}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      Different medicines in your catalogue
                    </p>
                  </div>

                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-500">
                        Low stock
                      </p>
                      <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
                        !
                      </span>
                    </div>
                    <p className="mt-4 text-3xl font-bold">
                      {loading ? "—" : summary.lowStock}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      Medicines at or below their reorder level
                    </p>
                  </div>

                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-500">
                        Expiring soon
                      </p>
                      <span className="rounded-lg bg-red-50 p-2 text-red-700">
                        ◷
                      </span>
                    </div>
                    <p className="mt-4 text-3xl font-bold">
                      {loading ? "—" : summary.expiringSoon}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      Medicines requiring expiry-date attention
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">
                    <div>
                      <h3 className="font-bold">Recent inventory</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Your medicine catalogue and available stock
                      </p>
                    </div>
                    <button
                      onClick={() => setActivePage("inventory")}
                      className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      View inventory →
                    </button>
                  </div>
                  {renderInventoryTable()}
                </div>

                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6">
                  <div className="flex items-start gap-4">
                    <div className="rounded-xl bg-violet-50 p-3 text-xl">
                      ✨
                    </div>
                    <div>
                      <h3 className="font-bold">Demand forecasting</h3>
                      <p className="mt-1 text-sm leading-6 text-gray-500">
                        AI-based medicine demand predictions are planned for a
                        future stage. This section is currently a placeholder
                        and does not generate forecasts yet.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Inventory */}
            {activePage === "inventory" && (
              <>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold">Medicine inventory</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Add medicines and manage stock batches.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={openAddMedicine}
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                    >
                      + Add Medicine
                    </button>

                    <AddStockForm
                      medicines={inventory.map((medicine) => ({
                        id: medicine.id,
                        name: medicine.name,
                      }))}
                      onSaved={loadInventory}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 p-5">
                    <div>
                      <h3 className="font-bold">All medicines</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {inventory.length} medicine
                        {inventory.length === 1 ? "" : "s"} in your catalogue
                      </p>
                    </div>

                    <div className="relative w-full sm:w-72">
                      <span className="absolute left-3 top-2.5 text-gray-400">
                        ⌕
                      </span>
                      <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search medicines..."
                        className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      />
                    </div>
                  </div>

                  {renderInventoryTable()}
                </div>
              </>
            )}

            {/* Placeholder pages */}
            {["sales", "suppliers", "reports"].includes(activePage) && (
              <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm sm:p-12">
                <div className="mx-auto max-w-lg text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700">
                    {navigation.find((item) => item.id === activePage)?.icon}
                  </div>
                  <h3 className="mt-4 text-xl font-bold">
                    {navigation.find((item) => item.id === activePage)?.label}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    This section has not been implemented yet. You can manage
                    medicines and stock batches from the Inventory section.
                  </p>
                  <button
                    onClick={() => setActivePage("inventory")}
                    className="mt-5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    Go to Inventory
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Add Medicine modal */}
      {isMedicineModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold">Add new medicine</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Enter the medicine details first.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsMedicineModalOpen(false)}
                className="rounded-lg px-3 py-2 text-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddMedicine} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Medicine name *
                </label>
                <input
                  required
                  value={medicineForm.name}
                  onChange={(event) =>
                    setMedicineForm({
                      ...medicineForm,
                      name: event.target.value,
                    })
                  }
                  placeholder="e.g. Paracetamol 500mg"
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Generic name
                  </label>
                  <input
                    value={medicineForm.generic_name}
                    onChange={(event) =>
                      setMedicineForm({
                        ...medicineForm,
                        generic_name: event.target.value,
                      })
                    }
                    placeholder="e.g. Paracetamol"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Category
                  </label>
                  <input
                    value={medicineForm.category}
                    onChange={(event) =>
                      setMedicineForm({
                        ...medicineForm,
                        category: event.target.value,
                      })
                    }
                    placeholder="e.g. Pain relief"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Manufacturer
                  </label>
                  <input
                    value={medicineForm.manufacturer}
                    onChange={(event) =>
                      setMedicineForm({
                        ...medicineForm,
                        manufacturer: event.target.value,
                      })
                    }
                    placeholder="Manufacturer name"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Barcode
                  </label>
                  <input
                    value={medicineForm.barcode}
                    onChange={(event) =>
                      setMedicineForm({
                        ...medicineForm,
                        barcode: event.target.value,
                      })
                    }
                    placeholder="Optional barcode"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Selling price (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={medicineForm.selling_price}
                    onChange={(event) =>
                      setMedicineForm({
                        ...medicineForm,
                        selling_price: event.target.value,
                      })
                    }
                    placeholder="0.00"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Reorder level *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={medicineForm.reorder_level}
                    onChange={(event) =>
                      setMedicineForm({
                        ...medicineForm,
                        reorder_level: event.target.value,
                      })
                    }
                    placeholder="10"
                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsMedicineModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingMedicine}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingMedicine ? "Saving..." : "Save Medicine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
