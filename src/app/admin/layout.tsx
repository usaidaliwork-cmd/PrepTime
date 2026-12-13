import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminNav } from "@/features/admin/components/AdminNav";

export const metadata: Metadata = { title: { template: "%s · Admin", default: "Admin" }, robots: { index: false } };

/** Every admin page checks the role itself (requireAdmin); the proxy also answers 404 to non-admins. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-10">
      <Suspense fallback={<div className="h-11 border-b border-line" />}>
        <AdminNav />
      </Suspense>
      <div className="mt-6">{children}</div>
    </div>
  );
}
