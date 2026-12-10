
import { LoginForm } from "@/components/login-form";

function MediFlowLogo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500 shadow-lg shadow-teal-950/20">
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className="h-8 w-8"
          aria-hidden="true"
        >
          <path
            d="M24 8v32M8 24h32"
            stroke="white"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M31 8c7 0 10 5 9 11"
            stroke="#99F6E4"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Medi<span className="text-teal-300">Flow</span>
        </h1>
        <p className="text-xs font-medium tracking-widest text-teal-100/70">
          SMART PHARMACY MANAGEMENT
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-white">
      <div className="grid min-h-screen lg:grid-cols-2">
        {/* Left: MediFlow branding */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-teal-950 to-teal-900 px-7 py-10 text-white sm:px-12 sm:py-12 lg:px-16 lg:py-14">
          {/* Decorative background shapes */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-teal-300/10" />
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full border border-teal-300/10" />
          <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl" />

          <div className="relative z-10">
            <MediFlowLogo />
          </div>

          <div className="relative z-10 my-12 max-w-xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2 text-sm text-teal-100">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              Smarter pharmacy operations
            </div>

            <h2 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl xl:text-6xl">
              Your pharmacy,
              <br />
              <span className="text-teal-300">flowing better.</span>
            </h2>

            <p className="mt-6 max-w-lg text-base leading-7 text-slate-300 sm:text-lg">
              Manage medicines, track expiry dates, simplify billing, and
              understand your pharmacy's performance—all in one place.
            </p>

            <div className="mt-9 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-400/15 text-teal-300">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 7h16M4 12h16M4 17h10"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <h3 className="font-semibold">Smart inventory</h3>
                <p className="mt-1 text-sm leading-5 text-slate-400">
                  Monitor stock levels and medicine expiry dates.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-400/15 text-teal-300">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h3 className="font-semibold">Business insights</h3>
                <p className="mt-1 text-sm leading-5 text-slate-400">
                  Track sales and make informed decisions.
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 border-t border-white/10 pt-5 text-sm text-slate-400">
            A simpler way to manage your pharmacy.
          </div>
        </section>

        {/* Right: Existing login form */}
        <section className="flex items-center justify-center bg-slate-50 px-5 py-12 sm:px-10 lg:px-12">
          <div className="w-full max-w-md">
            <div className="mb-7">
              <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
                Welcome to MediFlow
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Enter your credentials to access your pharmacy dashboard.
              </p>
            </div>

            <LoginForm />

            <p className="mt-6 text-center text-xs leading-5 text-slate-400">
              Your pharmacy workspace, securely in one place.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
