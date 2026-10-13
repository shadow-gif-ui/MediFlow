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

  return <MediFlowDashboard />;
}

export default function Home() {
  return (
    <Suspense fallback={<p>Loading MediFlow...</p>}>
      <AuthenticatedHome />
    </Suspense>
  );
}