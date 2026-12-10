import { NextResponse, connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPharmacyContext } from "@/lib/auth/pharmacy";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  await connection();

  try {
    const supabase = await createClient();
    const ctx = await getPharmacyContext(supabase);

    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    // Staff only learn their own role; the team list is for owners.
    if (ctx.role !== "owner") {
      return NextResponse.json({
        role: ctx.role,
        currentUserId: ctx.user.id,
        members: [],
        invites: [],
      });
    }

    const [membersResult, invitesResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("user_id, full_name, role, created_at")
        .eq("pharmacy_id", ctx.pharmacyId)
        .order("created_at", { ascending: true }),
      supabase
        .from("staff_invites")
        .select("id, created_at, expires_at")
        .eq("pharmacy_id", ctx.pharmacyId)
        .is("used_at", null)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }),
    ]);

    if (membersResult.error) throw membersResult.error;
    if (invitesResult.error) throw invitesResult.error;

    return NextResponse.json({
      role: ctx.role,
      currentUserId: ctx.user.id,
      members: (membersResult.data ?? []).map((member) => ({
        userId: member.user_id,
        fullName: member.full_name,
        role: member.role,
        createdAt: member.created_at,
      })),
      invites: (invitesResult.data ?? []).map((invite) => ({
        id: invite.id,
        createdAt: invite.created_at,
        expiresAt: invite.expires_at,
      })),
    });
  } catch (error) {
    console.error("Team API error:", error);

    return NextResponse.json(
      { error: "Could not load your team." },
      { status: 500 }
    );
  }
}

// Create a new staff code (shown once).
export async function POST() {
  try {
    const supabase = await createClient();
    const ctx = await getPharmacyContext(supabase);

    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    if (ctx.role !== "owner") {
      return NextResponse.json(
        { error: "Only the pharmacy owner can create staff codes." },
        { status: 403 }
      );
    }

    const { data, error } = await supabase.rpc("create_staff_invite");

    if (error) {
      console.error("Create staff invite failed:", error.message);

      return NextResponse.json(
        { error: "Could not create the staff code." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { code: data.code, expiresAt: data.expires_at },
      { status: 201 }
    );
  } catch (error) {
    console.error("Unexpected team API error:", error);

    return NextResponse.json(
      { error: "Could not create the staff code." },
      { status: 500 }
    );
  }
}

// Remove a staff member or cancel an unused code.
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const ctx = await getPharmacyContext(supabase);

    if (!ctx.ok) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    if (ctx.role !== "owner") {
      return NextResponse.json(
        { error: "Only the pharmacy owner can manage the team." },
        { status: 403 }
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

    const { type, id } = (body ?? {}) as { type?: unknown; id?: unknown };

    if (
      (type !== "member" && type !== "invite") ||
      typeof id !== "string" ||
      !UUID.test(id)
    ) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const { error } =
      type === "member"
        ? await supabase.rpc("remove_staff_member", { p_user_id: id })
        : await supabase.rpc("revoke_staff_invite", { p_invite_id: id });

    if (error) {
      console.error("Team removal failed:", error.message);

      return NextResponse.json(
        { error: "Could not complete that action." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unexpected team API error:", error);

    return NextResponse.json(
      { error: "Could not complete that action." },
      { status: 500 }
    );
  }
}