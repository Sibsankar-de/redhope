"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function AuthNotice({
  title = "Authentication Required",
  message,
  isUnauthorized = false,
}: {
  title?: string;
  message: string;
  isUnauthorized?: boolean;
}) {
  return (
    <Alert className="max-w-lg bg-card">
      <AlertCircle className="h-4 w-4 text-primary" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{message}</p>
        {isUnauthorized ? (
          <div className="flex items-center gap-2">
            <Button asChild size="sm">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/onboarding">Register Organization</Link>
            </Button>
          </div>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
