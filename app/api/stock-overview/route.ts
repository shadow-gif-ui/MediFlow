import { NextResponse, connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// India has no daylight saving, so dates are kept in IST and
// "expires today" means today in India, not in UTC.
const TZ = "Asia/Kolkata";
const DAY_MS = 86_400_000;

const dateKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(date);
const dayStart = (key: string) => new Date(`${key}T00:00:00+05:30`);

type BatchStatus = "expired" | "critical" | "warning" | "ok";

export async function GET() {
  await connection();

  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to view stock." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("pharmacy_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      return NextResponse.json(
        { error: "Could not load your pharmacy profile." },
        { status: 500 }
      );
    }

    if (!profile?.pharmacy_id) {
      return NextResponse.json(
        { error: "Your pharmacy profile is not set up yet." },
        { status: 403 }
      );
    }

    const pharmacyId = profile.pharmacy_id;

    const [medicinesResult, batchesResult, suppliersResult] =
      await Promise.all([
        supabase
          .from("medicines")
          .select("id, name, reorder_level")
          .eq("pharmacy_id", pharmacyId),
        supabase
          .from("medicine_batches")
          .select(
            "id, medicine_id, supplier_id, batch_number, quantity, purchase_price, expiry_date, created_at"
          )
          .eq("pharmacy_id", pharmacyId)
          .order("expiry_date", { ascending: true }),
        supabase
          .from("suppliers")
          .select("id, name, phone")
          .eq("pharmacy_id", pharmacyId),
      ]);

    if (medicinesResult.error) throw medicinesResult.error;
    if (batchesResult.error) throw batchesResult.error;
    if (suppliersResult.error) throw suppliersResult.error;

    const medicines = medicinesResult.data ?? [];
    const allBatches = batchesResult.data ?? [];
    const suppliers = suppliersResult.data ?? [];

    const today = dayStart(dateKey(new Date()));
    const daysUntil = (expiry: string) =>
      Math.round((dayStart(expiry).getTime() - today.getTime()) / DAY_MS);

    const medicineById = new Map(medicines.map((m) => [m.id, m]));
    const supplierById = new Map(suppliers.map((s) => [s.id, s]));

    // Batches that still hold units, with their expiry status.
    const batches = allBatches
      .filter((batch) => Number(batch.quantity) > 0)
      .map((batch) => {
        const daysLeft = daysUntil(batch.expiry_date);
        const status: BatchStatus =
          daysLeft < 0
            ? "expired"
            : daysLeft <= 30
              ? "critical"
              : daysLeft <= 90
                ? "warning"
                : "ok";

        return {
          id: batch.id as string,
          medicineName:
            medicineById.get(batch.medicine_id)?.name ?? "Unknown medicine",
          supplierName: supplierById.get(batch.supplier_id)?.name ?? null,
          batchNumber: batch.batch_number as string,
          quantity: Number(batch.quantity),
          purchasePrice: Number(batch.purchase_price || 0),
          expiryDate: batch.expiry_date as string,
          daysLeft,
          status,
        };
      });

    // Money and units at risk.
    let expiredUnits = 0;
    let expiredValue = 0;
    let expiringCount = 0;
    let expiringValue = 0;

    for (const batch of batches) {
      const value = batch.quantity * batch.purchasePrice;

      if (batch.status === "expired") {
        expiredUnits += batch.quantity;
        expiredValue += value;
      } else if (batch.status === "critical") {
        expiringCount += 1;
        expiringValue += value;
      }
    }

    // Usable stock per medicine (unexpired batches only).
    const stockByMedicine = new Map<string, number>();


    for (const batch of allBatches) {
      const quantity = Number(batch.quantity);

      if (quantity > 0 && daysUntil(batch.expiry_date) >= 0) {
        stockByMedicine.set(
          batch.medicine_id,
          (stockByMedicine.get(batch.medicine_id) ?? 0) + quantity
        );
      }
    }

    // The supplier of the most recently added batch is the likely reorder source.
    const lastSupplierByMedicine = new Map<
      string,
      { createdAt: string; supplierId: string }
    >();

    for (const batch of allBatches) {
      if (!batch.supplier_id) continue;

      const current = lastSupplierByMedicine.get(batch.medicine_id);

      if (!current || batch.created_at > current.createdAt) {
        lastSupplierByMedicine.set(batch.medicine_id, {
          createdAt: batch.created_at,
          supplierId: batch.supplier_id,
        });
      }
    }

    const lowStock = medicines
      .map((medicine) => {
        const stock = stockByMedicine.get(medicine.id) ?? 0;
        const reorderLevel = Number(medicine.reorder_level || 0);
        const supplier = supplierById.get(
          lastSupplierByMedicine.get(medicine.id)?.supplierId ?? ""
        );

        return {
          id: medicine.id as string,
          name: medicine.name as string,
          stock,
          reorderLevel,
          // Simple rule: refill to twice the reorder level.
          suggestedOrder: Math.max(reorderLevel * 2 - stock, 1),
          supplierName: supplier?.name ?? null,
          supplierPhone: supplier?.phone ?? null,
        };
      })
      .filter((item) => item.stock <= item.reorderLevel)
      .sort((a, b) => a.stock - b.stock);

    return NextResponse.json({
      summary: {
        expiredUnits,
        expiredValue,
        expiringCount,
        expiringValue,
        lowStockCount: lowStock.length,
      },
      batches,
      lowStock,
    });
  } catch (error) {
    console.error("Stock overview API error:", error);

    return NextResponse.json(
      { error: "Could not load stock information." },
      { status: 500 }
    );
  }
}