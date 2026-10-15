
import { NextResponse, connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
        { error: "Please sign in to view your inventory." },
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

    const { data: pharmacy, error: pharmacyError } = await supabase
      .from("pharmacies")
      .select("name")
      .eq("id", profile.pharmacy_id)
      .maybeSingle();

    if (pharmacyError) {
      return NextResponse.json(
        { error: "Could not load your pharmacy name." },
        { status: 500 }
      );
    }

    const { data: medicines, error: medicinesError } = await supabase
      .from("medicines")
      .select(
        "id, name, generic_name, category, selling_price, reorder_level"
      )
      .eq("pharmacy_id", profile.pharmacy_id)
      .order("name");

    if (medicinesError) {
      return NextResponse.json(
        { error: "Could not load medicines." },
        { status: 500 }
      );
    }

    const { data: batches, error: batchesError } = await supabase
      .from("medicine_batches")
      .select("medicine_id, quantity, expiry_date")
      .eq("pharmacy_id", profile.pharmacy_id);

    if (batchesError) {
      return NextResponse.json(
        { error: "Could not load stock batches." },
        { status: 500 }
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiryLimit = new Date(today);
    expiryLimit.setDate(expiryLimit.getDate() + 30);

    const todayKey = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    const expiryLimitKey = [
      expiryLimit.getFullYear(),
      String(expiryLimit.getMonth() + 1).padStart(2, "0"),
      String(expiryLimit.getDate()).padStart(2, "0"),
    ].join("-");

    const stockByMedicine = new Map<
      string,
      {
        stock: number;
        expiredStock: number;
        expiringSoon: boolean;
        nextExpiryDate: string | null;
      }
    >();

    for (const batch of batches ?? []) {
      const current = stockByMedicine.get(batch.medicine_id) ?? {
        stock: 0,
        expiredStock: 0,
        expiringSoon: false,
        nextExpiryDate: null,
      };

      const quantity = Number(batch.quantity) || 0;
      const expiryDate = batch.expiry_date;

      if (quantity > 0 && expiryDate < todayKey) {
        current.expiredStock += quantity;
      } else if (quantity > 0 && expiryDate >= todayKey) {
        current.stock += quantity;

        if (expiryDate <= expiryLimitKey) {
          current.expiringSoon = true;
        }

        if (
          current.nextExpiryDate === null ||
          expiryDate < current.nextExpiryDate
        ) {
          current.nextExpiryDate = expiryDate;
        }
      }

      stockByMedicine.set(batch.medicine_id, current);
    }

    const inventory = (medicines ?? []).map((medicine) => {
      const batchInfo = stockByMedicine.get(medicine.id);
      const stock = batchInfo?.stock ?? 0;
      const expiredStock = batchInfo?.expiredStock ?? 0;
      const reorderLevel = Number(medicine.reorder_level) || 0;

      let status = "In Stock";

      if (stock === 0) {
        status = expiredStock > 0 ? "Expired Stock" : "Out of Stock";
      } else if (stock <= reorderLevel) {
        status = "Low Stock";
      } else if (batchInfo?.expiringSoon) {
        status = "Expiring Soon";
      }

      return {
        ...medicine,
        stock,
        expiredStock,
        expiringSoon: batchInfo?.expiringSoon ?? false,
        nextExpiryDate: batchInfo?.nextExpiryDate ?? null,
        status,
      };
    });

    return NextResponse.json({
      pharmacyName: pharmacy?.name ?? "My Pharmacy",
      inventory,
      summary: {
        totalMedicines: inventory.length,
        lowStock: inventory.filter(
          (medicine) => medicine.stock <= Number(medicine.reorder_level)
        ).length,
        expiringSoon: inventory.filter(
          (medicine) => medicine.expiringSoon
        ).length,
        expiredMedicines: inventory.filter(
          (medicine) => medicine.expiredStock > 0
        ).length,
        expiredUnits: inventory.reduce(
          (total, medicine) => total + medicine.expiredStock,
          0
        ),
      },
    });
  } catch (error) {
    console.error("Dashboard data API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while loading inventory." },
      { status: 500 }
    );
  }
}
