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
        { error: "Please sign in again." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const medicine_id = String(body.medicine_id ?? "").trim();
    const batch_number = String(body.batch_number ?? "").trim();
    const quantity = Number(body.quantity);
    const purchase_price = Number(body.purchase_price);
    const expiry_date = String(body.expiry_date ?? "").trim();
    const supplier_id = body.supplier_id
      ? String(body.supplier_id).trim()
      : null;

    if (
      !medicine_id ||
      !batch_number ||
      !expiry_date ||
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(purchase_price) ||
      purchase_price < 0
    ) {
      return NextResponse.json(
        { error: "Enter a valid medicine, batch number, quantity, purchase price, and expiry date." },
        { status: 400 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("pharmacy_id")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile?.pharmacy_id) {
      return NextResponse.json(
        { error: "Your pharmacy profile was not found. Complete onboarding first." },
        { status: 403 }
      );
    }

    const { data: medicine, error: medicineError } = await supabase
      .from("medicines")
      .select("id")
      .eq("id", medicine_id)
      .eq("pharmacy_id", profile.pharmacy_id)
      .maybeSingle();

    if (medicineError || !medicine) {
      return NextResponse.json(
        { error: "Medicine not found in your pharmacy." },
        { status: 404 }
      );
    }

    const { data: batch, error: insertError } = await supabase
      .from("medicine_batches")
      .insert({
        pharmacy_id: profile.pharmacy_id,
        medicine_id,
        supplier_id,
        batch_number,
        quantity,
        purchase_price,
        expiry_date,
      })
      .select("id, batch_number, quantity, expiry_date")
      .single();

    if (insertError) {
      console.error("Batch insert failed:", insertError.message);
      return NextResponse.json(
        { error: "Could not add the stock batch. Check the batch details and database permissions." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, batch });
  } catch (error) {
    console.error("Batch API error:", error);
    return NextResponse.json(
      { error: "An unexpected server error occurred while adding stock." },
      { status: 500 }
    );
  }
}