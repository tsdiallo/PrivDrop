import type { Metadata } from "next";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: "Back office — PrivDrop",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-subtle md:flex-row">
      <aside className="border-b border-border bg-white md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <Link href="/admin" className="font-display text-lg font-extrabold tracking-tight">
            PRIV<span className="text-blood-500">DROP</span>
            <span className="ml-2 rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] font-sans tracking-normal text-text-muted">
              ADMIN
            </span>
          </Link>
        </div>
        <AdminNav />
      </aside>
      <main className="flex-1 px-4 py-8 text-text sm:px-8">{children}</main>
    </div>
  );
}
