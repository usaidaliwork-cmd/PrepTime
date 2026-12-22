import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { ChangePasswordForm, DeleteAccountForm, ProfileForm } from "@/features/auth/components/forms";
import { FormSkeleton } from "@/features/auth/components/FormSkeleton";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" width="max-w-3xl" />
    <div className="mx-auto max-w-3xl px-4 pb-12">
      <Suspense fallback={<Card className="mt-6"><FormSkeleton rows={1} /></Card>}>
        <SettingsContent />
      </Suspense>
    </div>
    </>
  );
}

async function SettingsContent() {
  const user = await requireUser("/settings");
  return (
    <div className="mt-6 space-y-6">
      <Card>
        <h2 className="mb-1 text-lg font-semibold">Profile</h2>
        <p className="mb-4 text-sm text-muted">Signed in as {user.email}</p>
        <ProfileForm fullName={user.fullName} />
      </Card>
      <Card>
        <h2 className="mb-4 text-lg font-semibold">Password</h2>
        <ChangePasswordForm hasPassword={user.hasPassword} />
      </Card>
      <Card className="border-red-200">
        <h2 className="mb-2 text-lg font-semibold text-danger">Delete account</h2>
        <DeleteAccountForm />
      </Card>
    </div>
  );
}
