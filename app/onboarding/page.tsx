"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "create" | "join";

export default function OnboardingPage() {
  const [mode, setMode] = useState<Mode>("create");
  const [fullName, setFullName] = useState("");
  const [pharmacyName, setPharmacyName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/auth/login");
        return;
      }

      const { error: rpcError } =
        mode === "create"
          ? await supabase.rpc("create_pharmacy_for_current_user", {
              p_name: pharmacyName.trim(),
              p_full_name: fullName.trim(),
            })
          : await supabase.rpc("join_pharmacy_with_code", {
              p_code: code.trim(),
              p_full_name: fullName.trim(),
            });

      if (rpcError) {
        throw rpcError;
      }

      router.push("/");
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : mode === "create"
            ? "Could not create your pharmacy. Please try again."
            : "Could not join the pharmacy. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const tabClass = (active: boolean) =>
    `flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
      active
        ? "bg-white text-emerald-800 shadow-sm"
        : "text-slate-600 hover:text-slate-900"
    }`;

  return (
    <main className="flex min-h-svh items-center justify-center bg-slate-50 p-6">
      <section className="w-full max-w-lg rounded-2xl border bg-white p-8 shadow-sm">
        <p className="mb-2 text-sm font-semibold text-emerald-700">MEDIFLOW</p>

        <h1 className="text-2xl font-bold text-slate-900">Get started</h1>

        <p className="mt-2 text-sm text-slate-600">
          Set up a new pharmacy, or join one that you work at.
        </p>

        <div className="mt-6 flex gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("create");
              setError("");
            }}
            className={tabClass(mode === "create")}
          >
            Create a pharmacy
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("join");
              setError("");
            }}
            className={tabClass(mode === "join")}
          >
            Join with a staff code
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium"
            >
              Your full name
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

          {mode === "create" ? (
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
          ) : (
            <div>
              <label htmlFor="code" className="mb-2 block text-sm font-medium">
                Staff code
              </label>

              <input
                id="code"
                type="text"
                required
                minLength={8}
                maxLength={30}
                autoComplete="off"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-lg border px-3 py-2.5 font-mono uppercase tracking-widest outline-none focus:ring-2 focus:ring-emerald-600"
                placeholder="XXXX-XXXX-XXXX-XXXX"
              />
              <p className="mt-2 text-xs text-slate-500">
                Ask the pharmacy owner for a code. Each code works once.
              </p>
            </div>
          )}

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
            {loading
              ? mode === "create"
                ? "Setting up pharmacy..."
                : "Joining..."
              : mode === "create"
                ? "Create my pharmacy"
                : "Join pharmacy"}
          </button>
        </form>
      </section>
    </main>
  );
}