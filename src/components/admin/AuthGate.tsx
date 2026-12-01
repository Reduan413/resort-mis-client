"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getMe } from "@/lib/api";

const AuthGate = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    getMe()
      .then(() => setOk(true))
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  if (!ok) return <p className="p-10 text-center text-sm text-ink/50">Checking your session…</p>;
  return <>{children}</>;
};

export default AuthGate;
