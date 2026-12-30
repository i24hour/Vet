"use client";

import { ActionButton } from "@/components/form";
import { Alert } from "@/components/ui";

export function VerifyBanner() {
  return (
    <Alert tone="warn">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>Please verify your email address to keep your account secure and to enrol in courses.</p>
        <ActionButton action="auth.resend" className="btn btn-outline btn-sm">Resend verification email</ActionButton>
      </div>
    </Alert>
  );
}
