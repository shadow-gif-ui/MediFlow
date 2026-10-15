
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
      return NextResponse.json(
        { error: "Please sign in again." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("pharmacy_id")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile?.pharmacy_id) {
      return NextResponse.json(
        { error: "Pharmacy profile not found." },
        { status: 403 }
      );
    }

    const { data: suppliers, error } = await supabase
      .from("suppliers")
      .select("id, name, phone, email, address, created_at")
      .eq("pharmacy_id", profile.pharmacy_id)
      .order("name", { ascending: true });

    if (error) {
      console.error("Supplier fetch failed:", error.message);
      return NextResponse.json(
        { error: "Could not load suppliers." },
        { status: 500 }
      );
    }

    return NextResponse.json({ suppliers });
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

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";

    const email =
      typeof body.email === "string" ? body.email.trim() : "";

    const address =
      typeof body.address === "string" ? body.address.trim() : "";

    if (!name) {
      return NextResponse.json(
        { error: "Supplier name is required." },
        { status: 400 }
      );
    }

    if (name.length > 150 || phone.length > 30 ||
        email.length > 254 || address.length > 1000) {
      return NextResponse.json(
        { error: "One or more supplier fields are too long." },
        { status: 400 }
      );
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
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
        { error: "Pharmacy profile not found." },
        { status: 403 }
      );
    }

    const { data: supplier, error } = await supabase
      .from("suppliers")
      .insert({
        pharmacy_id: profile.pharmacy_id,
        name,
        phone: phone || null,
        email: email || null,
        address: address || null,
      })
      .select("id, name, phone, email, address, created_at")
      .single();

    if (error) {
      console.error("Supplier insert failed:", error.message);
      return NextResponse.json(
        { error: "Could not save the supplier. Check database permissions." },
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

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    }

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";

    if (!id || !name) {
      return NextResponse.json({ error: "Supplier ID and name are required." }, { status: 400 });
    }

    if (
      name.length > 150 || phone.length > 30 ||
      email.length > 254 || address.length > 1000 ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      return NextResponse.json({ error: "Please check the supplier details." }, { status: 400 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("pharmacy_id")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile?.pharmacy_id) {
      return NextResponse.json({ error: "Pharmacy profile not found." }, { status: 403 });
    }

    const { data: supplier, error } = await supabase
      .from("suppliers")
      .update({
        name,
        phone: phone || null,
        email: email || null,
        address: address || null,
      })
      .eq("id", id)
      .eq("pharmacy_id", profile.pharmacy_id)
      .select("id, name, phone, email, address, created_at")
      .maybeSingle();

    if (error) {
      console.error("Supplier update failed:", error.message);
      return NextResponse.json({ error: "Could not update supplier." }, { status: 500 });
    }

    if (!supplier) {
      return NextResponse.json({ error: "Supplier not found." }, { status: 404 });
    }

    return NextResponse.json({ supplier });
  } catch (error) {
    console.error("Supplier PATCH error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    }

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";

    if (!id) {
      return NextResponse.json({ error: "Supplier ID is required." }, { status: 400 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("pharmacy_id")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile?.pharmacy_id) {
      return NextResponse.json({ error: "Pharmacy profile not found." }, { status: 403 });
    }

    const { data: supplier, error } = await supabase
      .from("suppliers")
      .delete()
      .eq("id", id)
      .eq("pharmacy_id", profile.pharmacy_id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Supplier delete failed:", error.message);
      return NextResponse.json(
        { error: "Could not delete supplier. It may be linked to existing stock batches." },
        { status: 409 }
      );
    }

    if (!supplier) {
      return NextResponse.json({ error: "Supplier not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Supplier DELETE error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}

