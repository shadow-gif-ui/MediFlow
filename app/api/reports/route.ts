
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("pharmacy_id")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile?.pharmacy_id) {
      return NextResponse.json(
        { error: "Pharmacy profile not found" },
        { status: 404 }
      );
    }

    const pharmacyId = profile.pharmacy_id;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    const expiryLimit = new Date(now);
    expiryLimit.setDate(now.getDate() + 30);
    const today = now.toISOString().slice(0, 10);
    const expiryDate = expiryLimit.toISOString().slice(0, 10);

    const [salesResult, medicinesResult, batchesResult] = await Promise.all([
      supabase
        .from("sales")
        .select("id, total_amount, payment_method, status, created_at")
        .eq("pharmacy_id", pharmacyId)
        .eq("status", "completed")
        .gte("created_at", monthStart.toISOString())
        .order("created_at", { ascending: false }),

      supabase
        .from("medicines")
        .select("id, name, generic_name, selling_price, reorder_level")
        .eq("pharmacy_id", pharmacyId),

      supabase
        .from("medicine_batches")
        .select("medicine_id, quantity, expiry_date")
        .eq("pharmacy_id", pharmacyId),
    ]);

    if (salesResult.error) throw salesResult.error;
    if (medicinesResult.error) throw medicinesResult.error;
    if (batchesResult.error) throw batchesResult.error;

    const sales = salesResult.data ?? [];
    const medicines = medicinesResult.data ?? [];
    const batches = batchesResult.data ?? [];

    const salesIds = sales.map((sale) => sale.id);

    const itemsResult =
      salesIds.length > 0
        ? await supabase
            .from("sale_items")
            .select("sale_id, medicine_id, quantity, line_total")
            .eq("pharmacy_id", pharmacyId)
            .in("sale_id", salesIds)
        : { data: [], error: null };

    if (itemsResult.error) throw itemsResult.error;

    const items = itemsResult.data ?? [];
    const revenue = sales.reduce(
      (sum, sale) => sum + Number(sale.total_amount || 0),
      0
    );

    const stockByMedicine = new Map<string, number>();

    for (const batch of batches) {
      stockByMedicine.set(
        batch.medicine_id,
        (stockByMedicine.get(batch.medicine_id) ?? 0) +
          Number(batch.quantity || 0)
      );
    }

    const lowStock = medicines
      .map((medicine) => ({
        id: medicine.id,
        name: medicine.name,
        stock: stockByMedicine.get(medicine.id) ?? 0,
        reorderLevel: Number(medicine.reorder_level || 0),
      }))
      .filter((medicine) => medicine.stock <= medicine.reorderLevel)
      .sort((a, b) => a.stock - b.stock);

    const expiringBatches = batches.filter(
      (batch) => batch.expiry_date >= today && batch.expiry_date <= expiryDate
    );

    const medicineNames = new Map(
      medicines.map((medicine) => [medicine.id, medicine.name])
    );

    const topMedicineMap = new Map<
      string,
      { medicineId: string; name: string; quantity: number; revenue: number }
    >();

    for (const item of items) {
      const current = topMedicineMap.get(item.medicine_id) ?? {
        medicineId: item.medicine_id,
        name: medicineNames.get(item.medicine_id) ?? "Unknown medicine",
        quantity: 0,
        revenue: 0,
      };

      current.quantity += Number(item.quantity || 0);
      current.revenue += Number(item.line_total || 0);
      topMedicineMap.set(item.medicine_id, current);
    }

    const topMedicines = Array.from(topMedicineMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);
      const dateKey = date.toISOString().slice(0, 10);

      const dailySales = sales.filter(
        (sale) => sale.created_at.slice(0, 10) === dateKey
      );

      return {
        date: dateKey,
        label: date.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
        }),
        revenue: dailySales.reduce(
          (sum, sale) => sum + Number(sale.total_amount || 0),
          0
        ),
        salesCount: dailySales.length,
      };
    });

    const paymentTotals = new Map<string, number>();

    for (const sale of sales) {
      const method = sale.payment_method || "other";
      paymentTotals.set(
        method,
        (paymentTotals.get(method) ?? 0) + Number(sale.total_amount || 0)
      );
    }

    return NextResponse.json({
      summary: {
        monthlyRevenue: revenue,
        monthlySales: sales.length,
        averageSale: sales.length ? revenue / sales.length : 0,
        medicineCount: medicines.length,
        lowStockCount: lowStock.length,
        expiringBatchCount: expiringBatches.length,
      },
      lastSevenDays,
      topMedicines,
      lowStock,
      expiringBatches: expiringBatches.map((batch) => ({
        medicineName: medicineNames.get(batch.medicine_id) ?? "Unknown medicine",
        quantity: Number(batch.quantity || 0),
        expiryDate: batch.expiry_date,
      })),
      paymentTotals: Array.from(paymentTotals, ([method, amount]) => ({
        method,
        amount,
      })),
    });
  } catch (error) {
    console.error("Reports API error:", error);

    return NextResponse.json(
      { error: "Unable to load reports" },
      { status: 500 }
    );
  }
}
