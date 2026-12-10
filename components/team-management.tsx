"use client";

import { useCallback, useEffect, useState } from "react";

type Member = {
  userId: string;
  fullName: string | null;
  role: string;
  createdAt: string;
};

type Invite = { id: string; createdAt: string; expiresAt: string };

type TeamData = {
  role: "owner" | "staff";
  currentUserId: string;
  members: Member[];
  invites: Invite[];
  error?: string;
};

const formatDate = (iso: string) => {
  const parsed = new Date(iso);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function TeamManagement() {
  const [data, setData] = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [newCode, setNewCode] = useState<{
    code: string;
    expiresAt: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/team", { cache: "no-store" });
      const json: TeamData = await response.json();

      if (!response.ok) {
        throw new Error(json.error || "Could not load your team.");
      }

      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your team.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createCode = async () => {
    setBusy(true);
    setError("");
    setCopied(false);

    try {
      const response = await fetch("/api/team", { method: "POST" });
      const json = await response.json();

      if (!response.ok) {
        throw new Error(json.error || "Could not create the staff code.");
      }

      setNewCode({ code: json.code, expiresAt: json.expiresAt });
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create the staff code."
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async (type: "member" | "invite", id: string) => {
    const message =
      type === "member"
        ? "Remove this staff member? They will lose access to the pharmacy."
        : "Cancel this unused code?";

    if (!window.confirm(message)) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/team", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      });
      const json = await response.json();

      if (!response.ok) {
        throw new Error(json.error || "Could not complete that action.");
      }

      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not complete that action."
      );
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    if (!newCode) return;

    try {
      await navigator.clipboard.writeText(newCode.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy automatically. Select the code and copy it.");
    }
  };

  if (loading && !data) {
    return (
      <p className="py-10 text-center text-sm text-gray-500">Loading team...</p>
    );
  }

  if (data && data.role !== "owner") {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">Team</h2>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          You are signed in as staff. Only the pharmacy owner can add or remove
          team members.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Add staff</h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-gray-500">
              Create a one-time code and give it to your staff member. They
              sign up, choose &quot;Join with a staff code&quot; and enter it.
              Each code works once and expires after 7 days.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void createCode()}
            disabled={busy}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Create staff code
          </button>
        </div>

        {newCode && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-800">
              Your new code. Copy it now: it will not be shown again.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="rounded-lg bg-white px-4 py-2 text-lg font-bold tracking-widest text-gray-900">
                {newCode.code}
              </code>
              <button
                type="button"
                onClick={() => void copyCode()}
                className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <p className="mt-2 text-xs text-emerald-700">
              Expires {formatDate(newCode.expiresAt)}
            </p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h3 className="text-lg font-bold text-gray-900">Team members</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data?.members ?? []).map((member) => (
                <tr key={member.userId}>
                  <td className="px-5 py-3 font-semibold text-gray-900">
                    {member.fullName || "Unnamed"}
                    {member.userId === data?.currentUserId && (
                      <span className="ml-2 text-xs font-normal text-gray-400">
                        (you)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                        member.role === "owner"
                          ? "bg-blue-50 text-blue-700 ring-blue-600/20"
                          : "bg-gray-100 text-gray-700 ring-gray-500/20"
                      }`}
                    >
                      {member.role === "owner" ? "Owner" : "Staff"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {formatDate(member.createdAt)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {member.role === "staff" && (
                      <button
                        type="button"
                        onClick={() => void remove("member", member.userId)}
                        disabled={busy}
                        className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h3 className="text-lg font-bold text-gray-900">Unused codes</h3>
          <p className="mt-1 text-sm text-gray-500">
            For security, codes are never shown again after you create them.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <tbody className="divide-y divide-gray-100">
              {(data?.invites ?? []).map((invite) => (
                <tr key={invite.id}>
                  <td className="px-5 py-3 text-gray-700">
                    Created {formatDate(invite.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    Expires {formatDate(invite.expiresAt)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void remove("invite", invite.id)}
                      disabled={busy}
                      className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}

              {(data?.invites ?? []).length === 0 && (
                <tr>
                  <td className="px-5 py-8 text-center text-sm text-gray-500">
                    No unused codes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}