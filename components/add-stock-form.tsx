
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type MedicineOption = {
  id: string;
  name: string;
};

type AddStockFormProps = {
  medicines: MedicineOption[];
  onSaved: () => Promise<void>;
};

type StockForm = {
  medicine_id: string;
  batch_number: string;
  quantity: string;
  purchase_price: string;
  expiry_date: string;
  supplier_id: string;
};

const initialForm: StockForm = {
  medicine_id: "",
  batch_number: "",
  quantity: "",
  purchase_price: "",
  expiry_date: "",
  supplier_id: "",
};

export default function AddStockForm({
  medicines,
  onSaved,
}: AddStockFormProps) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<StockForm>(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [suppliers, setSuppliers] = useState<
    { id: string; name: string }[]
  >([]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    (async () => {
      try {
        const response = await fetch("/api/suppliers");
        const data = await response.json();

        if (!cancelled && response.ok) {
          setSuppliers(data.suppliers ?? []);
        }
      } catch {
        // The supplier list is optional; stock can still be saved without it.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const quantity = Number(form.quantity);
    const purchasePrice = Number(form.purchase_price);

    if (!form.medicine_id) {
      setError("Please select a medicine.");
      return;
    }

    if (!form.batch_number.trim()) {
      setError("Please enter a batch number.");
      return;
    }

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setError("Quantity must be a positive whole number.");
      return;
    }

    if (
      form.purchase_price.trim() === "" ||
      !Number.isFinite(purchasePrice) ||
      purchasePrice < 0
    ) {
      setError("Enter a valid purchase price.");
      return;
    }

    if (!form.expiry_date) {
      setError("Please select the batch expiry date.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/batches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          medicine_id: form.medicine_id,
          batch_number: form.batch_number.trim(),
          quantity,
          purchase_price: purchasePrice,
          expiry_date: form.expiry_date,
          supplier_id: form.supplier_id || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save this stock batch.");
      }

      const selectedMedicine = medicines.find(
        (medicine) => medicine.id === form.medicine_id
      );

      setSuccess(
        `Stock batch saved for ${selectedMedicine?.name ?? "medicine"}.`
      );
      setForm(initialForm);
      setOpen(false);

      // Refresh inventory and stock totals after the batch is saved.
      await onSaved();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving stock."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setError("");
          setSuccess("");
          setOpen(true);
        }}
        className="rounded-lg border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
      >
        + Add Stock
      </button>

      {success && (
        <p role="status" className="mt-3 text-sm text-emerald-700">
          {success}
        </p>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              setOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-stock-title"
            className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h3 id="add-stock-title" className="text-xl font-bold">
                  Add Stock Batch
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Record a new batch of an existing medicine.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                aria-label="Close form"
                className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {medicines.length === 0 ? (
              <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                Add a medicine first. It will appear here once your inventory
                has loaded.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="stock-medicine"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Select Medicine *
                  </label>
                  <select
                    id="stock-medicine"
                    required
                    value={form.medicine_id}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        medicine_id: event.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="">Choose a medicine</option>
                    {medicines.map((medicine) => (
                      <option key={medicine.id} value={medicine.id}>
                        {medicine.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="stock-batch-number"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Batch Number *
                  </label>
                  <input
                    id="stock-batch-number"
                    required
                    maxLength={100}
                    value={form.batch_number}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        batch_number: event.target.value,
                      })
                    }
                    placeholder="e.g. PCM-2026-01"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stock-supplier"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Supplier (optional)
                  </label>
                  <select
                    id="stock-supplier"
                    value={form.supplier_id}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        supplier_id: event.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="">No supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="stock-quantity"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      Quantity *
                    </label>
                    <input
                      id="stock-quantity"
                      type="number"
                      required
                      min="1"
                      step="1"
                      value={form.quantity}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          quantity: event.target.value,
                        })
                      }
                      placeholder="e.g. 100"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="stock-purchase-price"
                      className="mb-1.5 block text-sm font-medium"
                    >
                      Purchase Price per Unit (₹) *
                    </label>
                    <input
                      id="stock-purchase-price"
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={form.purchase_price}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          purchase_price: event.target.value,
                        })
                      }
                      placeholder="e.g. 15.50"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="stock-expiry"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Expiry Date *
                  </label>
                  <input
                    id="stock-expiry"
                    type="date"
                    required
                    value={form.expiry_date}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        expiry_date: event.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setOpen(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Stock"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
