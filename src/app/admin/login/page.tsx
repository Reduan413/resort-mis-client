import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Staff login · Nila Coral", robots: { index: false } };

const LoginPage = () => {
  return (
    <main className="grid min-h-screen place-items-center bg-ink px-5">
      <div className="w-full max-w-sm rounded-3xl bg-shell p-8 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-coral">Staff only</p>
        <h1 className="mt-2 font-display text-3xl font-semibold">Nila Coral admin</h1>
        <p className="mt-1 text-sm text-ink/60">Sign in to manage bookings and website content.</p>
        <LoginForm />
      </div>
    </main>
  );
};

export default LoginPage;
