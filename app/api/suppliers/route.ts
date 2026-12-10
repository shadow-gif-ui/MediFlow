import { NextResponse, connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPharmacyContext } from "@/lib/auth/pharmacy";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELDS = "id, name, phone, email, address, created_at";
const OWNER_ONLY = "Only the pharmacy owner can manage suppliers.";

type SupplierInput = {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
};

function parseSupplier(
  body: Record<string, unknown>
): { ok: true; value: SupplierInput } | { ok: false; error: string } {
  const text = (value: unknown) =>
    typeof value === "string" ? value.trim() : "";

  const name = text(body.name);
  const phone = text(body.phone);
  const email = text(body.email);
  const address = text(body.address);

  if (!name) {
    return { ok: false, error: "Supplier name is required." };
  }

  if (
    name.length > 150 ||
    phone.length > 30 ||
    email.length > 254 ||
    address.length > 1000
  ) {
    return { ok: false, error: "One or more supplier fields are too long." };
  }

  if (email && !EMAIL.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  return {
    ok: true,
    value: {
      name,
      phone: phone || null,
      email: email || null,
      address: address || null,
    },
  };
}

async function readBody(
  request: Request
): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();

    return body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export async function GET() {
  await connection();

  try {
    const supabase = await createClient();
    const ctx = await getPharmacyContext(supabase);

    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const { data: suppliers, error } = await supabase
      .from("suppliers")
      .select(FIELDS)
      .eq("pharmacy_id", ctx.pharmacyId)
      .order("name", { ascending: true });

    if (error) {
      console.error("Supplier fetch failed:", error.message);

      return NextResponse.json(
        { error: "Could not load suppliers." },
        { status: 500 }
      );
    }

    return NextResponse.json({ suppliers: suppliers ?? [], role: ctx.role });
  } catch (error) {
    console.error("Suppliers GET error:", error);

    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const ctx = await getPharmacyContext(supabase);

    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    if (ctx.role !== "owner") {
      return NextResponse.json({ error: OWNER_ONLY }, { status: 403 });
    }

    const body = await readBody(request);

    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const parsed = parseSupplier(body);

    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { data: supplier, error } = await supabase
      .from("suppliers")
      .insert({ pharmacy_id: ctx.pharmacyId, ...parsed.value })
      .select(FIELDS)
      .single();

    if (error) {
      console.error("Supplier insert failed:", error.message);

      return NextResponse.json(
        { error: "Could not save the supplier." },
        { status: 500 }
      );
    }

    return NextResponse.json({ supplier }, { status: 201 });
  } catch (error) {
    console.error("Suppliers POST error:", error);

    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const ctx = await getPharmacyContext(supabase);

    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    if (ctx.role !== "owner") {
      return NextResponse.json({ error: OWNER_ONLY }, { status: 403 });
    }

    const body = await readBody(request);

    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const id = typeof body.id === "string" ? body.id : "";

    if (!UUID.test(id)) {
      return NextResponse.json(
        { error: "A valid supplier ID is required." },
        { status: 400 }
      );
    }

    const parsed = parseSupplier(body);

    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { data: supplier, error } = await supabase
      .from("suppliers")
      .update(parsed.value)
      .eq("id", id)
      .eq("pharmacy_id", ctx.pharmacyId)
      .select(FIELDS)
      .maybeSingle();

    if (error) {
      console.error("Supplier update failed:", error.message);

      return NextResponse.json(
        { error: "Could not update supplier." },
        { status: 500 }
      );
    }

    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ supplier });
  } catch (error) {
    console.error("Supplier PATCH error:", error);

    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const ctx = await getPharmacyContext(supabase);

    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    if (ctx.role !== "owner") {
      return NextResponse.json({ error: OWNER_ONLY }, { status: 403 });
    }

    const body = await readBody(request);
    const id = typeof body?.id === "string" ? body.id : "";

    if (!UUID.test(id)) {
      return NextResponse.json(
        { error: "A valid supplier ID is required." },
        { status: 400 }
      );
    }

    const { data: supplier, error } = await supabase
      .from("suppliers")
      .delete()
      .eq("id", id)
      .eq("pharmacy_id", ctx.pharmacyId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Supplier delete failed:", error.message);

      // 23503 = still referenced by stock batches.
      return NextResponse.json(
        {
          error:
            error.code === "23503"
              ? "Could not delete supplier. It is linked to existing stock batches."
              : "Could not delete supplier.",
        },
        { status: error.code === "23503" ? 409 : 500 }
      );
    }

    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Supplier DELETE error:", error);

    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}