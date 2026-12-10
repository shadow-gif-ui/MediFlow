import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPharmacyContext } from "@/lib/auth/pharmacy";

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
    const text = (value: unknown) =>
      typeof value === "string" ? value.trim() : "";

    const name = text(data.name);
    const category = text(data.category);
    const genericName = text(data.generic_name);
    const manufacturer = text(data.manufacturer);
    const barcode = text(data.barcode);
    const sellingPrice = Number(data.selling_price);
    const reorderLevel = Number(data.reorder_level);

    if (!name) {
      return NextResponse.json(
        { error: "Medicine name is required." },
        { status: 400 }
      );
    }

    if (
      name.length > 150 ||
      genericName.length > 150 ||
      manufacturer.length > 150 ||
      category.length > 100 ||
      barcode.length > 64
    ) {
      return NextResponse.json(
        { error: "One or more medicine fields are too long." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(sellingPrice) ||
      sellingPrice < 0 ||
      !Number.isSafeInteger(reorderLevel) ||
      reorderLevel < 0
    ) {
      return NextResponse.json(
        {
          error:
            "Enter a valid selling price and a whole-number reorder level of zero or more.",
        },
        { status: 400 }
      );
    }

    const { data: medicine, error: insertError } = await supabase
      .from("medicines")
      .insert({
        pharmacy_id: ctx.pharmacyId,
        name,
        category: category || null,
        generic_name: genericName || null,
        manufacturer: manufacturer || null,
        barcode: barcode || null,
        selling_price: sellingPrice,
        reorder_level: reorderLevel,
      })
      .select(
        "id, name, generic_name, category, manufacturer, barcode, selling_price, reorder_level"
      )
      .single();

    if (insertError) {
      console.error("Medicine insert failed:", insertError.message);

      return NextResponse.json(
        { error: "Could not save the medicine. Please check your details." },
        { status: 400 }
      );
    }

    return NextResponse.json({ medicine }, { status: 201 });
  } catch (error) {
    console.error("Medicine API error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}