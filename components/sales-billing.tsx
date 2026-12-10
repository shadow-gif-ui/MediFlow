
"use client";

import { useCallback, useEffect, useState } from "react";

type Medicine = {
  id: string;
  name: string;
  generic_name?: string | null;
  category?: string | null;
  selling_price: number;
  stock: number;
  status?: string;
};

type CartItem = {
  medicine: Medicine;
  quantity: number;
};

type Sale = {
  id: string;
  total_amount: number | string;
  payment_method: string;
  status: string;
  created_at: string;
};

type SaleResult = {
  success: boolean;
  sale_id: string;
  total_amount: number | string;
  payment_method: string;
};

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

export default function SalesBilling() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastSale, setLastSale] = useState<SaleResult | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [inventoryResponse, salesResponse] = await Promise.all([
        fetch("/dashboard-data", { cache: "no-store" }),
        fetch("/api/sales", { cache: "no-store" }),
      ]);

      const inventoryData = await inventoryResponse.json();
      const salesData = await salesResponse.json();

      if (!inventoryResponse.ok) {
        throw new Error(
          inventoryData.error || "Could not load your inventory."
        );
      }

      if (!salesResponse.ok) {
        throw new Error(
          salesData.error || "Could not load recent sales."
        );
      }

      setMedicines(inventoryData.inventory ?? []);
      setSales(salesData.sales ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load billing data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const addToCart = (medicine: Medicine) => {
    setError("");
    setNotice("");
    setLastSale(null);

    if (medicine.stock <= 0) {
      setError("This medicine has no usable stock available.");
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) => item.medicine.id === medicine.id
      );

      if (existing) {
        if (existing.quantity >= medicine.stock) {
          setError("You cannot add more than the available stock.");
          return current;
        }

        return current.map((item) =>
          item.medicine.id === medicine.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { medicine, quantity: 1 }];
    });
  };

  const changeQuantity = (medicineId: string, quantity: number) => {
    setError("");
    setNotice("");
    setLastSale(null);

    if (quantity <= 0) {
      setCart((current) =>
        current.filter((item) => item.medicine.id !== medicineId)
      );
      return;
    }

    const medicine = medicines.find((item) => item.id === medicineId);

    if (!medicine || quantity > medicine.stock) {
      setError("Quantity cannot exceed usable stock.");
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.medicine.id === medicineId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const total = cart.reduce(
    (sum, item) => sum + item.medicine.selling_price * item.quantity,
    0
  );

  const filteredMedicines = medicines.filter((medicine) => {
    const term = search.trim().toLowerCase();

    return (
      medicine.name.toLowerCase().includes(term) ||
      (medicine.generic_name ?? "").toLowerCase().includes(term) ||
      (medicine.category ?? "").toLowerCase().includes(term)
    );
  });

  const checkout = async () => {
    if (cart.length === 0) {
      setError("Add at least one medicine to the cart.");
      return;
    }

    setCheckingOut(true);
    setError("");
    setNotice("");
    setLastSale(null);

    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            medicine_id: item.medicine.id,
            quantity: item.quantity,
          })),
          payment_method: paymentMethod,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Checkout failed.");
      }

      const sale = data.sale as SaleResult;

      setLastSale(sale);
      setNotice("Sale completed successfully!");
      setCart([]);

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not complete the sale."
      );
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-600">
        Loading sales and inventory...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Sales &amp; Billing
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Create pharmacy sales and review recent transactions.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800"
        >
          {notice}
        </div>
      )}

      {lastSale && (
        <section className="rounded-2xl border border-green-200 bg-green-50 p-5">
          <h2 className="font-semibold text-green-900">
            Sale confirmation
          </h2>
          <p className="mt-2 text-sm text-green-800">
            Sale ID: {lastSale.sale_id}
          </p>
          <p className="mt-1 text-xl font-bold text-green-900">
            {currency(Number(lastSale.total_amount))}
          </p>
          <p className="mt-1 text-sm capitalize text-green-800">
            Payment: {lastSale.payment_method}
          </p>
          <button
            type="button"
            onClick={() => window.print()}
            className="mt-3 rounded-lg border border-green-700 px-4 py-2 text-sm font-medium text-green-900 hover:bg-green-100"
          >
            Print confirmation
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <section className="rounded-2xl border border-gray-200 bg-white p-5 xl:col-span-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Medicine inventory
            </h2>
            <span className="text-sm text-gray-500">
              {filteredMedicines.length} medicines
            </span>
          </div>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search medicine or category..."
            className="mt-4 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <div className="mt-4 space-y-3">
            {filteredMedicines.length === 0 ? (
              <p className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
                No matching medicines found.
              </p>
            ) : (
              filteredMedicines.map((medicine) => (
                <div
                  key={medicine.id}
                  className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">
                      {medicine.name}
                    </p>
                    {medicine.generic_name && (
                      <p className="text-sm text-gray-500">
                        {medicine.generic_name}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-gray-600">
                      {medicine.category || "Uncategorized"} ·{" "}
                      {currency(Number(medicine.selling_price))}
                    </p>
                    <p
                      className={`mt-1 text-xs ${
                        medicine.stock > 0
                          ? "text-green-700"
                          : "text-red-600"
                      }`}
                    >
                      Usable stock: {medicine.stock}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => addToCart(medicine)}
                    disabled={medicine.stock <= 0}
                    className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    Add to cart
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="h-fit rounded-2xl border border-gray-200 bg-white p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Current bill
            </h2>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              {cart.length} items
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {cart.length === 0 ? (
              <div className="rounded-xl bg-gray-50 p-6 text-center">
                <p className="font-medium text-gray-700">
                  Your cart is empty
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Add medicines from the inventory.
                </p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.medicine.id}
                  className="border-b border-gray-100 pb-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        {item.medicine.name}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {currency(Number(item.medicine.selling_price))} each
                      </p>
                    </div>
                    <p className="font-semibold text-gray-900">
                      {currency(
                        Number(item.medicine.selling_price) * item.quantity
                      )}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.medicine.name} quantity`}
                      onClick={() =>
                        changeQuantity(
                          item.medicine.id,
                          item.quantity - 1
                        )
                      }
                      className="h-8 w-8 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                      −
                    </button>
                    <span className="min-w-6 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.medicine.name} quantity`}
                      disabled={item.quantity >= item.medicine.stock}
                      onClick={() =>
                        changeQuantity(
                          item.medicine.id,
                          item.quantity + 1
                        )
                      }
                      className="h-8 w-8 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.medicine.id, 0)}
                      className="ml-auto text-sm text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-5 border-t border-gray-200 pt-4">
            <label
              htmlFor="payment-method"
              className="text-sm font-medium text-gray-700"
            >
              Payment method
            </label>
            <select
              id="payment-method"
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
              className="mt-2 w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm text-gray-900"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-sm text-gray-600">Total amount</span>
              <span className="text-2xl font-bold text-gray-900">
                {currency(total)}
              </span>
            </div>

            <button
              type="button"
              onClick={checkout}
              disabled={checkingOut || cart.length === 0}
              className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              {checkingOut ? "Processing sale..." : "Complete sale"}
            </button>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Recent sales
          </h2>
          <button
            type="button"
            onClick={() => void loadData()}
            className="self-start text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            Refresh
          </button>
        </div>

        {sales.length === 0 ? (
          <p className="mt-4 rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
            No sales recorded yet. Completed transactions will appear here.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Sale ID</th>
                  <th className="px-3 py-3 font-medium">Payment</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id} className="border-b border-gray-100">
                    <td className="whitespace-nowrap px-3 py-4 text-gray-600">
                      {new Date(sale.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-4 font-mono text-xs text-gray-600">
                      {sale.id.slice(0, 8)}
                    </td>
                    <td className="px-3 py-4 capitalize text-gray-700">
                      {sale.payment_method}
                    </td>
                    <td className="px-3 py-4 capitalize text-gray-700">
                      {sale.status}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-right font-semibold text-gray-900">
                      {currency(Number(sale.total_amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
