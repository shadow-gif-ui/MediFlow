
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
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
    .select("pharmacy_id, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json(
      { error: "Could not load your pharmacy profile." },
      { status: 500 }
    );
  }

  if (!profile) {
    return NextResponse.json(
      { error: "Your pharmacy profile is not set up yet." },
      { status: 403 }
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

  const stockByMedicine = new Map<
    string,
    { stock: number; expiringSoon: boolean }
  >();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiryLimit = new Date(today);
  expiryLimit.setDate(expiryLimit.getDate() + 30);

  for (const batch of batches ?? []) {
    const current = stockByMedicine.get(batch.medicine_id) ?? {
      stock: 0,
      expiringSoon: false,
    };

    current.stock += batch.quantity;

    const expiry = new Date(`${batch.expiry_date}T00:00:00`);

    if (
      batch.quantity > 0 &&
      expiry >= today &&
      expiry <= expiryLimit
    ) {
      current.expiringSoon = true;
    }

    stockByMedicine.set(batch.medicine_id, current);
  }

  const inventory = (medicines ?? []).map((medicine) => {
    const batchInfo = stockByMedicine.get(medicine.id);
    const stock = batchInfo?.stock ?? 0;

    return {
      ...medicine,
      stock,
      status:
        stock === 0
          ? "Out of Stock"
          : stock <= medicine.reorder_level
            ? "Low Stock"
            : batchInfo?.expiringSoon
              ? "Expiring Soon"
              : "In Stock",
      expiringSoon: batchInfo?.expiringSoon ?? false,
    };
  });

  return NextResponse.json({
    pharmacyName: profile.full_name,
    inventory,
    summary: {
      totalMedicines: inventory.length,
      lowStock: inventory.filter(
        (medicine) =>
          medicine.stock <= medicine.reorder_level
      ).length,
      expiringSoon: inventory.filter(
        (medicine) => medicine.expiringSoon
      ).length,
    },
  });
}
