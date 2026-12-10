"use client";

import { useCallback, useEffect, useState } from "react";

type BatchStatus = "expired" | "critical" | "warning" | "ok";

type Batch = {
  id: string;
  medicineName: string;
  supplierName: string | null;
  batchNumber: string;
  quantity: number;
  purchasePrice: number;
  expiryDate: string;
  daysLeft: number;
  status: BatchStatus;
};

type LowStockItem = {
  id: string;
  name: string;
  stock: number;
  reorderLevel: number;
  suggestedOrder: number;
  supplierName: string | null;
  supplierPhone: string | null;
};

type Overview = {
  summary: {
    expiredUnits: number;
    expiredValue: number;
    expiringCount: number;
    expiringValue: number;
    lowStockCount: number;
  };
  batches: Batch[];
  lowStock: LowStockItem[];
  error?: string;
};

type Filter = "all" | "expired" | "30" | "90";

const STATUS_STYLE: Record<BatchStatus, { label: string; classes: string }> = {
  expired: {
    label: "Expired",
    classes: "bg-red-50 text-red-700 ring-red-600/20",
  },
  critical: {
    label: "Within 30 days",
    classes: "bg-orange-50 text-orange-800 ring-orange-600/20",
  },
  warning: {
    label: "Within 90 days",
    classes: "bg-amber-50 text-amber-800 ring-amber-600/20",
  },
  ok: {
    label: "OK",
    classes: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All batches" },
  { key: "expired", label: "Expired" },
  { key: "30", label: "Within 30 days" },
  { key: "90", label: "Within 90 days" },
];

const inr = (value: number) =>
  `₹${Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date: string) => {
  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function BatchesAlerts() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/stock-overview", {
        cache: "no-store",
      });
      const json: Overview = await response.json();

      if (!response.ok) {
        throw new Error(json.error || "Could not load stock information.");
      }

      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load stock information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const batches = (data?.batches ?? []).filter((batch) => {
    if (filter === "expired") return batch.status === "expired";
    if (filter === "30") return batch.status === "critical";
    if (filter === "90")
      return batch.status === "critical" || batch.status === "warning";
    return true;
  });

  const lowStock = data?.lowStock ?? [];

  const copyReorderList = async () => {
    const lines = lowStock.map(
      (item) =>
        `- ${item.name}: order ${item.suggestedOrder} (in stock ${item.stock}, reorder level ${item.reorderLevel})${
          item.supplierName ? ` | ${item.supplierName}` : ""
        }`
    );

    try {
      await navigator.clipboard.writeText(
        `Reorder list\n${lines.join("\n")}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy automatically. Select the table and copy it.");
    }
  };

  if (loading && !data) {
    return (
      <p className="py-10 text-center text-sm text-gray-500">
        Loading batches and alerts...
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Expired stock</p>
          <p className="mt-2 text-3xl font-bold text-red-700">
            {(data?.summary.expiredUnits ?? 0).toLocaleString("en-IN")} units
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Cost tied up: {inr(data?.summary.expiredValue ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Expiring within 30 days
          </p>
          <p className="mt-2 text-3xl font-bold text-orange-700">
            {(data?.summary.expiringCount ?? 0).toLocaleString("en-IN")} batches
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Cost at risk: {inr(data?.summary.expiringValue ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Need reordering</p>
          <p className="mt-2 text-3xl font-bold text-amber-700">
            {(data?.summary.lowStockCount ?? 0).toLocaleString("en-IN")}{" "}
            medicines
          </p>
          <p className="mt-2 text-xs text-gray-500">
            At or below their reorder level
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Stock batches</h3>
            <p className="mt-1 text-sm text-gray-500">
              Sorted by earliest expiry. Billing sells the earliest-expiring
              batch first.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                aria-pressed={filter === item.key}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === item.key
                    ? "bg-blue-600 text-white"
                    : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                <th className="px-5 py-3 font-semibold">Medicine</th>
                <th className="px-4 py-3 font-semibold">Batch</th>
                <th className="px-4 py-3 font-semibold">Units</th>
                <th className="px-4 py-3 font-semibold">Expiry</th>
                <th className="px-4 py-3 font-semibold">Supplier</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {batches.map((batch) => (
                <tr key={batch.id} className="hover:bg-blue-50/40">
                  <td className="px-5 py-3 font-semibold text-gray-900">
                    {batch.medicineName}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {batch.batchNumber}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {batch.quantity.toLocaleString("en-IN")}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {formatDate(batch.expiryDate)}
                    <span className="ml-2 text-xs text-gray-400">
                      {batch.daysLeft < 0
                        ? `${Math.abs(batch.daysLeft)} days ago`
                        : batch.daysLeft === 0
                          ? "today"
                          : `in ${batch.daysLeft} days`}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {batch.supplierName ?? "—"}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[batch.status].classes}`}
                    >
                      {STATUS_STYLE[batch.status].label}
                    </span>
                  </td>
                </tr>
              ))}

              {batches.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-gray-500"
                  >
                    No batches match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Reorder list</h3>
            <p className="mt-1 text-sm text-gray-500">
              Suggested quantity refills each medicine to twice its reorder
              level.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void copyReorderList()}
            disabled={lowStock.length === 0}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? "Copied!" : "Copy list"}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                <th className="px-5 py-3 font-semibold">Medicine</th>
                <th className="px-4 py-3 font-semibold">In stock</th>
                <th className="px-4 py-3 font-semibold">Reorder level</th>
                <th className="px-4 py-3 font-semibold">Suggested order</th>
                <th className="px-5 py-3 font-semibold">Last supplier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {lowStock.map((item) => (
                <tr key={item.id} className="hover:bg-blue-50/40">
                  <td className="px-5 py-3 font-semibold text-gray-900">
                    {item.name}
                  </td>
                  <td
                    className={`px-4 py-3 font-bold tabular-nums ${
                      item.stock === 0 ? "text-red-600" : "text-amber-700"
                    }`}
                  >
                    {item.stock.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {item.reorderLevel.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {item.suggestedOrder.toLocaleString("en-IN")}
                  </td>
                  <td className="px-5 py-3 text-gray-600">
                    {item.supplierName ?? "—"}
                    {item.supplierPhone && (
                      <span className="ml-2 text-xs text-gray-400">
                        {item.supplierPhone}
                      </span>
                    )}
                  </td>
                </tr>
              ))}

              {lowStock.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-sm text-gray-500"
                  >
                    Everything is above its reorder level.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}