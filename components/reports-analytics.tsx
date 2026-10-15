
"use client";

import { useCallback, useEffect, useState } from "react";

type ReportData = {
  summary: {
    monthlyRevenue: number;
    monthlySales: number;
    averageSale: number;
    medicineCount: number;
    lowStockCount: number;
    expiringBatchCount: number;
  };
  lastSevenDays: {
    date: string;
    label: string;
    revenue: number;
    salesCount: number;
  }[];
  topMedicines: {
    medicineId: string;
    name: string;
    quantity: number;
    revenue: number;
  }[];
  lowStock: {
    id: string;
    name: string;
    stock: number;
    reorderLevel: number;
  }[];
  expiringBatches: {
    medicineName: string;
    quantity: number;
    expiryDate: string;
  }[];
  paymentTotals: { method: string; amount: number }[];
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

export default function ReportsAnalytics() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/reports", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load reports.");
      }

      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  if (loading) {
    return <div className="p-8 text-slate-500">Loading reports...</div>;
  }

  if (error || !report) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <p className="font-semibold text-red-700">{error || "No report data."}</p>
        <button
          onClick={() => void loadReports()}
          className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  const cards = [
    { label: "Revenue this month", value: money(report.summary.monthlyRevenue) },
    { label: "Completed sales", value: String(report.summary.monthlySales) },
    { label: "Average sale value", value: money(report.summary.averageSale) },
    { label: "Medicines in catalogue", value: String(report.summary.medicineCount) },
    { label: "Low-stock medicines", value: String(report.summary.lowStockCount) },
    { label: "Batches expiring in 30 days", value: String(report.summary.expiringBatchCount) },
  ];

  const maxRevenue = Math.max(
    1,
    ...report.lastSevenDays.map((day) => day.revenue)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your pharmacy’s sales and inventory performance.
          </p>
        </div>

        <button
          onClick={() => void loadReports()}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
        >
          Refresh reports
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className="mt-3 text-2xl font-bold text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Sales — last 7 days</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">
            Revenue recorded for each day.
          </p>

          <div className="space-y-4">
            {report.lastSevenDays.map((day) => (
              <div key={day.date}>
                <div className="mb-1 flex justify-between gap-3 text-sm">
                  <span className="text-slate-600">{day.label}</span>
                  <span className="font-medium text-slate-900">
                    {money(day.revenue)}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-600"
                    style={{
                      width: `${(day.revenue / maxRevenue) * 100}%`,
                    }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {day.salesCount} sale{day.salesCount === 1 ? "" : "s"}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Top-selling medicines</h2>
          <p className="mb-4 mt-1 text-sm text-slate-500">
            Ranked by quantity sold this month.
          </p>

          {report.topMedicines.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No completed sales this month yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-slate-500">
                  <tr>
                    <th className="py-3 pr-3">Medicine</th>
                    <th className="py-3 pr-3">Units sold</th>
                    <th className="py-3">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {report.topMedicines.map((medicine) => (
                    <tr key={medicine.medicineId} className="border-b last:border-0">
                      <td className="py-3 pr-3 font-medium text-slate-800">
                        {medicine.name}
                      </td>
                      <td className="py-3 pr-3">{medicine.quantity}</td>
                      <td className="py-3">{money(medicine.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h3 className="mb-3 mt-6 font-semibold text-slate-800">
            Revenue by payment method
          </h3>
          {report.paymentTotals.length === 0 ? (
            <p className="text-sm text-slate-500">No payment data available.</p>
          ) : (
            <div className="space-y-3">
              {report.paymentTotals.map((payment) => (
                <div key={payment.method} className="flex justify-between gap-3 text-sm">
                  <span className="capitalize text-slate-600">{payment.method}</span>
                  <span className="font-semibold">{money(payment.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Low-stock medicines</h2>
          <p className="mb-4 mt-1 text-sm text-slate-500">
            Medicines at or below their configured reorder level.
          </p>

          {report.lowStock.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">No low-stock medicines.</p>
          ) : (
            <div className="space-y-3">
              {report.lowStock.map((medicine) => (
                <div key={medicine.id} className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-3">
                  <span className="font-medium text-slate-800">{medicine.name}</span>
                  <span className="shrink-0 text-sm font-semibold text-amber-800">
                    {medicine.stock} left / reorder at {medicine.reorderLevel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Expiring stock</h2>
          <p className="mb-4 mt-1 text-sm text-slate-500">
            Batches with expiry dates within the next 30 days.
          </p>

          {report.expiringBatches.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">
              No batches expiring in the next 30 days.
            </p>
          ) : (
            <div className="space-y-3">
              {report.expiringBatches.map((batch, index) => (
                <div key={`${batch.medicineName}-${batch.expiryDate}-${index}`} className="flex items-center justify-between gap-3 rounded-xl bg-red-50 p-3">
                  <div>
                    <p className="font-medium text-slate-800">{batch.medicineName}</p>
                    <p className="text-xs text-slate-500">
                      Expires {batch.expiryDate}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-red-700">
                    {batch.quantity} units
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
