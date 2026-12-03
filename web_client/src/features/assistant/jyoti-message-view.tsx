"use client";

import * as React from "react";
import { AlertCircle, Check, Copy, ThumbsDown, ThumbsUp } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { JyotiLogo } from "@/components/brand/jyoti-logo";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AiMessage } from "@/domain/types";

export function JyotiMessageView({ message }: { message: AiMessage }) {
  const isUser = message.role === "USER";
  const [copied, setCopied] = React.useState(false);

  async function handleCopy() {
    if (!message.content || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-2xl rounded-2xl bg-foreground px-4 py-2.5 text-sm text-background">
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 py-2">
      <div className="flex items-center gap-2">
        <JyotiLogo size="sm" />
        <span className="text-xs font-semibold tracking-tight text-foreground">
          Jyoti
        </span>
      </div>

      <div className="pl-7 space-y-2 text-sm leading-relaxed text-foreground">
        {message.isError ? (
          <div className="inline-flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{message.content || "Something went wrong. Try again."}</span>
          </div>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="text-base font-semibold tracking-tight text-foreground mt-3 mb-1.5">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="text-sm font-semibold tracking-tight text-foreground mt-3 mb-1.5">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="text-sm font-medium text-foreground mt-2.5 mb-1">
                {children}
              </h3>
            ),
            p: ({ children }) => (
              <p className="leading-relaxed text-foreground mb-2 last:mb-0">
                {children}
              </p>
            ),
            ul: ({ children }) => (
              <ul className="list-disc pl-5 space-y-1 mb-2">{children}</ul>
            ),
            ol: ({ children }) => (
              <ol className="list-decimal pl-5 space-y-1 mb-2">{children}</ol>
            ),
            li: ({ children }) => (
              <li className="leading-relaxed text-foreground">{children}</li>
            ),
            strong: ({ children }) => (
              <strong className="font-semibold text-foreground">
                {children}
              </strong>
            ),
            code: ({ children, className }) => {
              const isBlock = Boolean(className?.includes("language-"));
              if (isBlock) {
                return (
                  <code className="block overflow-x-auto rounded-md border border-border bg-muted px-3 py-2 font-mono text-xs text-foreground">
                    {children}
                  </code>
                );
              }
              return (
                <code className="rounded-xs bg-muted px-1 py-0.5 font-mono text-xs text-foreground">
                  {children}
                </code>
              );
            },
            pre: ({ children }) => <pre className="my-2">{children}</pre>,
            blockquote: ({ children }) => (
              <blockquote className="border-l-2 border-primary pl-3 text-muted-foreground italic my-2">
                {children}
              </blockquote>
            ),
            table: ({ children }) => (
              <div className="my-2 overflow-x-auto rounded-md border border-border bg-surface">
                <table className="w-full border-collapse text-left text-xs">
                  {children}
                </table>
              </div>
            ),
            thead: ({ children }) => (
              <thead className="border-b border-border bg-muted/60 text-muted-foreground">
                {children}
              </thead>
            ),
            th: ({ children }) => (
              <th className="px-3 py-2 font-semibold">{children}</th>
            ),
            td: ({ children }) => (
              <td className="border-t border-border px-3 py-2 font-mono text-xs">
                {children}
              </td>
            ),
            a: ({ href, children }) => (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-4 hover:text-primary/80"
              >
                {children}
              </a>
            ),
          }}
        >
          {message.content}
        </ReactMarkdown>
        )}

        {!message.isError && message.content.length > 0 ? (
          <div className="flex items-center gap-1 pt-1 text-muted-foreground">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => void handleCopy()}
                  aria-label={copied ? "Copied" : "Copy response"}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {copied ? "Copied" : "Copy"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Like response"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Like</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Dislike response"
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Dislike</TooltipContent>
            </Tooltip>
          </div>
        ) : null}
      </div>
    </div>
  );
}
