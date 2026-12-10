
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Supplier = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  created_at: string;
};

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
};

export default function SuppliersManagement() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/suppliers");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load suppliers.");
      }

      setSuppliers(data.suppliers ?? []);
      setIsOwner(data.role === "owner");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load suppliers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  function startAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setMessage("");
    setError("");
    setShowForm(true);
  }

  function startEdit(supplier: Supplier) {
    setForm({
      name: supplier.name,
      phone: supplier.phone ?? "",
      email: supplier.email ?? "",
      address: supplier.address ?? "",
    });
    setEditingId(supplier.id);
    setMessage("");
    setError("");
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/suppliers", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingId ? { ...form, id: editingId } : form
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not save supplier.");
      }

      setMessage(editingId ? "Supplier updated." : "Supplier added.");
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadSuppliers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save supplier."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteSupplier(supplier: Supplier) {
    const confirmed = window.confirm(
      `Delete supplier "${supplier.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/suppliers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: supplier.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not delete supplier.");
      }

      setMessage("Supplier deleted.");
      await loadSuppliers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete supplier."
      );
    }
  }

  const filteredSuppliers = suppliers.filter((supplier) => {
    const text = [
      supplier.name,
      supplier.phone ?? "",
      supplier.email ?? "",
      supplier.address ?? "",
    ]
      .join(" ")
      .toLowerCase();

    return text.includes(search.toLowerCase());
  });

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            Supplier Management
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage pharmacy suppliers and their contact information.
          </p>
        </div>

        <button
          onClick={startAdd}
          hidden={!isOwner}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + Add Supplier
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total suppliers</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {suppliers.length}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">With phone numbers</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {suppliers.filter((s) => s.phone).length}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">With email addresses</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {suppliers.filter((s) => s.email).length}
          </p>
        </div>
      </div>

      {message && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-gray-200 bg-white p-5"
        >
          <h3 className="text-lg font-semibold text-gray-900">
            {editingId ? "Edit Supplier" : "Add New Supplier"}
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Supplier name *
              <input
                required
                maxLength={150}
                className={inputClass}
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="e.g. ABC Pharma Distributors"
              />
            </label>

            <label className="space-y-1 text-sm font-medium text-gray-700">
              Phone
              <input
                type="tel"
                maxLength={30}
                className={inputClass}
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                placeholder="Supplier contact number"
              />
            </label>

            <label className="space-y-1 text-sm font-medium text-gray-700">
              Email
              <input
                type="email"
                maxLength={254}
                className={inputClass}
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                placeholder="supplier@example.com"
              />
            </label>

            <label className="space-y-1 text-sm font-medium text-gray-700">
              Address
              <input
                maxLength={1000}
                className={inputClass}
                value={form.address}
                onChange={(e) =>
                  setForm({ ...form, address: e.target.value })
                }
                placeholder="Supplier address"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Save Changes" : "Save Supplier"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 p-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suppliers by name, phone, email, or address..."
            className={inputClass}
          />
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-gray-500">
            Loading suppliers...
          </p>
        ) : filteredSuppliers.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-gray-800">
              {search ? "No matching suppliers" : "No suppliers yet"}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {search
                ? "Try another search."
                : "Add your first supplier to get started."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Supplier</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Address</th>
                  <th className="px-4 py-3 font-semibold">{isOwner ? "Actions" : ""}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {supplier.name}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {supplier.phone || "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {supplier.email || "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {supplier.address || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-3">
                        <button
                          onClick={() => startEdit(supplier)}
                          hidden={!isOwner}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => void deleteSupplier(supplier)}
                          hidden={!isOwner}
                          className="font-medium text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
