import type { Metadata } from "next";
import Sidebar from "@/components/admin/Sidebar";
import AuthGate from "@/components/admin/AuthGate";

export const metadata: Metadata = { title: "Admin · Nila Coral", robots: { index: false } };

// Static shell. AuthGate checks the session via GET /api/auth/me; every /api/admin/* call
// is also protected on the server, which is the real security boundary.
const PanelLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-[#f4f1ec] lg:flex">
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <AuthGate>{children}</AuthGate>
      </main>
    </div>
  );
};

export default PanelLayout;
