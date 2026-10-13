
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function OnboardingPage() {
  const [fullName, setFullName] = useState("");
  const [pharmacyName, setPharmacyName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/auth/login");
        return;
      }

      const { error: onboardingError } = await supabase.rpc(
        "create_pharmacy_for_current_user",
        {
          p_name: pharmacyName.trim(),
          p_full_name: fullName.trim(),
        }
      );

      if (onboardingError) {
        throw onboardingError;
      }

      router.push("/protected");
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create your pharmacy. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-slate-50 p-6">
      <section className="w-full max-w-lg rounded-2xl border bg-white p-8 shadow-sm">
        <p className="mb-2 text-sm font-semibold text-emerald-700">
          MEDIFLOW
        </p>

        <h1 className="text-2xl font-bold text-slate-900">
          Set up your pharmacy
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Tell us a little about yourself and your pharmacy to get started.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium"
            >
              Owner's full name
            </label>

            <input
              id="fullName"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:ring-2 focus:ring-emerald-600"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label
              htmlFor="pharmacyName"
              className="mb-2 block text-sm font-medium"
            >
              Pharmacy name
            </label>

            <input
              id="pharmacyName"
              type="text"
              required
              minLength={2}
              maxLength={150}
              value={pharmacyName}
              onChange={(e) => setPharmacyName(e.target.value)}
              className="w-full rounded-lg border px-3 py-2.5 outline-none focus:ring-2 focus:ring-emerald-600"
              placeholder="e.g. City Care Pharmacy"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {loading ? "Setting up pharmacy..." : "Create my pharmacy"}
          </button>
        </form>

        <p className="mt-5 text-xs text-slate-500">
          Your pharmacy and owner profile will be saved to your MediFlow
          database.
        </p>
      </section>
    </main>
  );
}
