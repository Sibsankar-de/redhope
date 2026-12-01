"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{message}</CardDescription>
      </CardHeader>
      {isUnauthorized ? (
        <CardContent className="flex items-center gap-2">
          <Link href="/login">
            <Button size="sm">Sign In</Button>
          </Link>
          <Link href="/onboarding">
            <Button size="sm" variant="outline">
              Register Organization
            </Button>
          </Link>
        </CardContent>
      ) : null}
    </Card>
  );
}
