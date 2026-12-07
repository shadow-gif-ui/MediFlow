import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import MediFlowDashboard from "@/components/mediflow-dashboard";

async function AuthenticatedHome() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/auth/login");
  }

  // Signed in but no pharmacy yet: finish onboarding first.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("pharmacy_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profileError && !profile?.pharmacy_id) {
    redirect("/onboarding");
  }

  return <MediFlowDashboard />;
}

export default function Home() {
  return (
    <Suspense fallback={<p>Loading MediFlow...</p>}>
      <AuthenticatedHome />
    </Suspense>
  );
}