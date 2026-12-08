import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPharmacyContext } from "@/lib/auth/pharmacy";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const parsed = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const ctx = await getPharmacyContext(supabase);

    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const data = (body ?? {}) as Record<string, unknown>;

    const medicineId =
      typeof data.medicine_id === "string" ? data.medicine_id.trim() : "";
    const batchNumber =
      typeof data.batch_number === "string" ? data.batch_number.trim() : "";
    const expiryDate =
      typeof data.expiry_date === "string" ? data.expiry_date.trim() : "";
    const quantity = data.quantity;
    const purchasePrice = data.purchase_price;
    const rawSupplier = data.supplier_id ?? null;

    if (rawSupplier !== null && typeof rawSupplier !== "string") {
      return NextResponse.json(
        { error: "Choose a valid supplier." },
        { status: 400 }
      );
    }

    const supplierId = rawSupplier && rawSupplier.trim() ? rawSupplier.trim() : null;

    if (!UUID.test(medicineId) || (supplierId && !UUID.test(supplierId))) {
      return NextResponse.json(
        { error: "Choose a valid medicine and supplier." },
        { status: 400 }
      );
    }

    if (!batchNumber || batchNumber.length > 100) {
      return NextResponse.json(
        { error: "Enter a batch number of 100 characters or fewer." },
        { status: 400 }
      );
    }

    if (
      typeof quantity !== "number" ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 2147483647
    ) {
      return NextResponse.json(
        { error: "Quantity must be a positive whole number." },
        { status: 400 }
      );
    }

    if (
      typeof purchasePrice !== "number" ||
      !Number.isFinite(purchasePrice) ||
      purchasePrice < 0
    ) {
      return NextResponse.json(
        { error: "Enter a valid purchase price." },
        { status: 400 }
      );
    }

    if (!isRealDate(expiryDate)) {
      return NextResponse.json(
        { error: "Enter a valid expiry date." },
        { status: 400 }
      );
    }

    // The medicine must belong to this pharmacy.
    const { data: medicine, error: medicineError } = await supabase
      .from("medicines")
      .select("id")
      .eq("id", medicineId)
      .eq("pharmacy_id", ctx.pharmacyId)
      .maybeSingle();

    if (medicineError) {
      return NextResponse.json(
        { error: "Could not verify the selected medicine." },
        { status: 500 }
      );
    }

    if (!medicine) {
      return NextResponse.json(
        { error: "Medicine not found in your pharmacy." },
        { status: 404 }
      );
    }

    // So must the supplier, when one is chosen.
    if (supplierId) {
      const { data: supplier, error: supplierError } = await supabase
        .from("suppliers")
        .select("id")
        .eq("id", supplierId)
        .eq("pharmacy_id", ctx.pharmacyId)
        .maybeSingle();

      if (supplierError) {
        return NextResponse.json(
          { error: "Could not verify the selected supplier." },
          { status: 500 }
        );
      }

      if (!supplier) {
        return NextResponse.json(
          { error: "Supplier not found in your pharmacy." },
          { status: 404 }
        );
      }
    }

    const { data: batch, error: insertError } = await supabase
      .from("medicine_batches")
      .insert({
        pharmacy_id: ctx.pharmacyId,
        medicine_id: medicineId,
        supplier_id: supplierId,
        batch_number: batchNumber,
        quantity,
        purchase_price: purchasePrice,
        expiry_date: expiryDate,
      })
      .select("id, batch_number, quantity, expiry_date")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          {
            error:
              "This batch number already exists for this medicine. Use a different batch number.",
          },
          { status: 409 }
        );
      }

      console.error("Batch insert failed:", insertError.message);

      return NextResponse.json(
        { error: "Could not add the stock batch. Check the batch details." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, batch }, { status: 201 });
  } catch (error) {
    console.error("Batch API error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred while adding stock." },
      { status: 500 }
    );
  }
}