
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function ProtectedPageContent(): Promise<React.ReactNode> {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/auth/login");
  }

  redirect("/");
}

export default function ProtectedPage() {
  return (
    <Suspense fallback={<p>Checking your session...</p>}>
      <ProtectedPageContent />
    </Suspense>
  );
}
