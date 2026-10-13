
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in first." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("pharmacy_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Your pharmacy profile could not be found." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";
    const category =
      typeof body.category === "string" ? body.category.trim() : "";
    const genericName =
      typeof body.generic_name === "string"
        ? body.generic_name.trim()
        : "";
    const manufacturer =
      typeof body.manufacturer === "string"
        ? body.manufacturer.trim()
        : "";
    const barcode =
      typeof body.barcode === "string" ? body.barcode.trim() : "";

    const sellingPrice = Number(body.selling_price);
    const reorderLevel = Number(body.reorder_level);

    if (!name) {
      return NextResponse.json(
        { error: "Medicine name is required." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(sellingPrice) ||
      sellingPrice < 0 ||
      !Number.isFinite(reorderLevel) ||
      reorderLevel < 0 ||
      !Number.isInteger(reorderLevel)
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
        pharmacy_id: profile.pharmacy_id,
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
  } catch {
    return NextResponse.json(
      { error: "Invalid request or unexpected server error." },
      { status: 400 }
    );
  }
}
