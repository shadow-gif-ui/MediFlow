import { NextResponse, connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

const PAYMENT_METHODS = ["cash", "card", "upi", "other"] as const;

type PaymentMethod = (typeof PAYMENT_METHODS)[number];

type CartItem = {
  medicine_id: string;
  quantity: number;
};

function isValidCartItem(item: unknown): item is CartItem {
  if (typeof item !== "object" || item === null) {
    return false;
  }

  const value = item as Record<string, unknown>;

  return (
    typeof value.medicine_id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value.medicine_id
    ) &&
    typeof value.quantity === "number" &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity > 0 &&
    value.quantity <= 2147483647
  );
}

// Create a sale securely using the Supabase database function.
export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to create a sale." },
        { status: 401 }
      );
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

    if (typeof body !== "object" || body === null) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;
    const items = data.items;
    const paymentMethod = data.payment_method ?? "cash";

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return NextResponse.json(
        { error: "Add between 1 and 100 cart items." },
        { status: 400 }
      );
    }

    if (!items.every(isValidCartItem)) {
      return NextResponse.json(
        { error: "Each item needs a valid medicine ID and positive quantity." },
        { status: 400 }
      );
    }

    if (
      typeof paymentMethod !== "string" ||
      !PAYMENT_METHODS.includes(paymentMethod as PaymentMethod)
    ) {
      return NextResponse.json(
        { error: "Choose cash, card, UPI, or other as the payment method." },
        { status: 400 }
      );
    }

    const { data: sale, error: saleError } = await supabase.rpc(
      "create_pharmacy_sale",
      {
        p_items: items.map((item) => ({
          medicine_id: item.medicine_id,
          quantity: item.quantity,
        })),
        p_payment_method: paymentMethod,
      }
    );

    if (saleError) {
      console.error("Sale creation failed:", saleError.message);

      const message = saleError.message;
      const isAuthError =
        message.includes("Authentication required") ||
        message.includes("No pharmacy is associated");

      return NextResponse.json(
        {
          error: isAuthError
            ? "Your account is not linked to a pharmacy. Please sign in again or contact the pharmacy administrator."
            : message,
        },
        { status: isAuthError ? 403 : 400 }
      );
    }

    return NextResponse.json({ sale }, { status: 201 });
  } catch (error) {
    console.error("Unexpected sales API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while processing the sale." },
      { status: 500 }
    );
  }
}

// Retrieve recent sales for the signed-in user's pharmacy.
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
        { error: "Please sign in to view sales." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("pharmacy_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile lookup failed:", profileError.message);

      return NextResponse.json(
        { error: "Could not load your pharmacy profile." },
        { status: 500 }
      );
    }

    if (!profile?.pharmacy_id) {
      return NextResponse.json(
        { error: "No pharmacy is associated with your account." },
        { status: 403 }
      );
    }

    const { data: sales, error: salesError } = await supabase
      .from("sales")
      .select(
        "id, total_amount, payment_method, status, created_at"
      )
      .eq("pharmacy_id", profile.pharmacy_id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (salesError) {
      console.error("Sales history query failed:", salesError.message);

      return NextResponse.json(
        { error: "Could not load recent sales." },
        { status: 500 }
      );
    }

    return NextResponse.json({ sales: sales ?? [] });
  } catch (error) {
    console.error("Unexpected sales history error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while loading sales." },
      { status: 500 }
    );
  }
}