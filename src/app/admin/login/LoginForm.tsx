"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { errorMessage, login } from "@/lib/api";

const inputCls = "mt-1 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 outline-none focus:border-lagoon focus:ring-4 focus:ring-lagoon/15";
const labelCls = "text-xs font-bold uppercase tracking-wide text-ink/55";

const LoginForm = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setPending(true);
    try {
      await login(email, password);
      router.replace("/admin"); // stay "pending" while the dashboard loads
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  };

  return (
    <form className="mt-6 space-y-3" onSubmit={handleSubmit}>
      <label className="block">
        <span className={labelCls}>Email</span>
        <input type="email" required autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Password</span>
        <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
      </label>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>}
      <button disabled={pending} className="w-full rounded-lg bg-coral py-2.5 font-bold text-white hover:bg-coral-dark disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="pt-1 text-center text-sm text-ink/60">
        No account yet?{" "}
        <Link href="/admin/register" className="font-bold text-coral hover:underline">
          Register
        </Link>
      </p>
    </form>
  );
};

export default LoginForm;
