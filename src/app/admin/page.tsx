import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/Card";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Suspense fallback={<div className="h-8 w-48 animate-pulse rounded bg-line" />}>
        <AdminContent />
      </Suspense>
    </div>
  );
}

/** Role is checked on the server; non-admins get "not found". */
async function AdminContent() {
  const admin = await requireAdmin();
  return (
    <>
      <h1 className="text-2xl font-bold">Admin</h1>
      <Card className="mt-6">
        <p className="text-muted">
          Signed in as admin ({admin.email}). Question editing, templates, settings and stats are built in Phase 7.
        </p>
      </Card>
    </>
  );
}
