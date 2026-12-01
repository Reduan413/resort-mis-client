"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { errorMessage, register } from "@/lib/api";

const inputCls = "mt-1 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 outline-none focus:border-lagoon focus:ring-4 focus:ring-lagoon/15";
const labelCls = "text-xs font-bold uppercase tracking-wide text-ink/55";

const RegisterForm = () => {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", code: "" });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setPending(true);
    try {
      // Creates the account and signs in (the backend sets the login cookie).
      await register({ name: form.name, email: form.email, password: form.password, code: form.code });
      router.replace("/admin"); // stay "pending" while the dashboard loads
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  };

  return (
    <form className="mt-6 space-y-3" onSubmit={handleSubmit}>
      <label className="block">
        <span className={labelCls}>Full name</span>
        <input required autoFocus maxLength={80} autoComplete="name" value={form.name} onChange={set("name")} className={inputCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Email</span>
        <input type="email" required maxLength={120} autoComplete="username" value={form.email} onChange={set("email")} className={inputCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Password</span>
        <input type="password" required minLength={8} maxLength={200} autoComplete="new-password" value={form.password} onChange={set("password")} className={inputCls} />
        <span className="mt-1 block text-xs text-ink/45">At least 8 characters.</span>
      </label>
      <label className="block">
        <span className={labelCls}>Confirm password</span>
        <input type="password" required minLength={8} maxLength={200} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} className={inputCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Registration code</span>
        <input type="password" required autoComplete="off" value={form.code} onChange={set("code")} className={inputCls} />
        <span className="mt-1 block text-xs text-ink/45">Ask the resort manager for this code.</span>
      </label>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>}
      <button disabled={pending} className="w-full rounded-lg bg-coral py-2.5 font-bold text-white hover:bg-coral-dark disabled:opacity-60">
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="pt-1 text-center text-sm text-ink/60">
        Already have an account?{" "}
        <Link href="/admin/login" className="font-bold text-coral hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
};

export default RegisterForm;
