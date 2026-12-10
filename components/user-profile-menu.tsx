
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountInfo = {
  id: string;
  email: string;
  name: string;
  role: string;
  pharmacy: string;
};

export default function UserProfileMenu() {
  const router = useRouter();
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadAccount() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        setAccount(null);
        setLoading(false);
        router.replace("/auth/login");
        return;
      }

      const user = data.user;
      const metadata = user.user_metadata ?? {};
      const appMetadata = user.app_metadata ?? {};

      const name =
        metadata.full_name ||
        metadata.name ||
        metadata.display_name ||
        user.email?.split("@")[0] ||
        "Account";

      setAccount({
        id: user.id,
        email: user.email || "Email unavailable",
        name: String(name),
        role: String(
          metadata.role || appMetadata.role || "Not specified"
        ),
        pharmacy: String(
          metadata.pharmacy_name ||
            metadata.pharmacy ||
            "Not available"
        ),
      });

      setLoading(false);
    }

    loadAccount();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setAccount(null);
        router.replace("/auth/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function handleLogout() {
    const confirmed = window.confirm(
      "Are you sure you want to log out of MediFlow?"
    );

    if (!confirmed) return;

    setLoggingOut(true);
    setError("");

    try {
      const supabase = createClient();
      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        setError("Unable to log out. Please try again.");
        setLoggingOut(false);
        return;
      }

      router.replace("/auth/login");
      router.refresh();
    } catch {
      setError("Something went wrong while logging out.");
      setLoggingOut(false);
    }
  }

  const initials = account?.name
    ? account.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "U";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Open account menu"
        aria-expanded={isOpen}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
      >
        {account ? (
          <span>{initials}</span>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-slate-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              MediFlow Account
            </p>

            {loading ? (
              <p className="mt-3 text-sm text-slate-500">
                Loading account...
              </p>
            ) : (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                    {initials}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {account?.name || "Account unavailable"}
                    </p>
                    <p className="break-all text-sm text-slate-500">
                      {account?.email || "Not signed in"}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="p-5">
            <p className="mb-4 text-sm font-semibold text-slate-900">
              Account Information
            </p>

            <div className="space-y-4 text-sm">
              <div>
                <p className="text-slate-500">Full name</p>
                <p className="mt-1 break-words font-medium text-slate-800">
                  {account?.name || "Unavailable"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Email address</p>
                <p className="mt-1 break-all font-medium text-slate-800">
                  {account?.email || "Unavailable"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Role</p>
                <p className="mt-1 font-medium capitalize text-slate-800">
                  {account?.role || "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Pharmacy</p>
                <p className="mt-1 break-words font-medium text-slate-800">
                  {account?.pharmacy || "Not available"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">User ID</p>
                <p className="mt-1 break-all font-mono text-xs text-slate-600">
                  {account?.id || "Unavailable"}
                </p>
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut || loading || !account}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loggingOut ? "Logging out..." : "Log Out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
