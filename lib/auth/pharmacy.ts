import type { SupabaseClient, User } from "@supabase/supabase-js";

export type PharmacyContext =
  | {
      ok: true;
      user: User;
      pharmacyId: string;
      role: "owner" | "staff";
      fullName: string | null;
    }
  | { ok: false; status: 401 | 403 | 500; error: string };

export async function getPharmacyContext(
  supabase: SupabaseClient
): Promise<PharmacyContext> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, status: 401, error: "Please sign in." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("pharmacy_id, role, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) {
    return {
      ok: false,
      status: 500,
      error: "Could not load your pharmacy profile.",
    };
  }

  if (!profile?.pharmacy_id) {
    return {
      ok: false,
      status: 403,
      error: "Your pharmacy profile is not set up yet.",
    };
  }

  return {
    ok: true,
    user,
    pharmacyId: profile.pharmacy_id as string,
    // Anything that isn't exactly "owner" is treated as staff (least privilege).
    role: profile.role === "owner" ? "owner" : "staff",
    fullName: (profile.full_name as string | null) ?? null,
  };
}