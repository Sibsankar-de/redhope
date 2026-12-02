import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  AiInsightSeverity,
  AiMessage,
  AiStructuredBlock,
} from "@/domain/types";
import { cn } from "@/lib/utils";

const TONE_CLASS: Record<AiInsightSeverity, string> = {
  OK: "text-status-ok",
  INFO: "text-status-info",
  WARN: "text-status-warn",
  CRITICAL: "text-status-critical",
};

function StructuredBlockView({ block }: { block: AiStructuredBlock }) {
  if (block.type === "metrics") {
    return (
      <div className="space-y-2 rounded-sm border border-border bg-background p-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {block.title}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {block.items.map((item) => (
            <div
              key={item.label}
              className="rounded-sm border border-border bg-surface px-3 py-2"
            >
              <div className="text-[11px] text-muted-foreground">
                {item.label}
              </div>
              <div
                className={cn(
                  "mt-0.5 font-mono text-sm font-bold tabular-nums",
                  item.tone ? TONE_CLASS[item.tone] : "text-foreground",
                )}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "table") {
    return (
      <div className="rounded-sm border border-border bg-background overflow-hidden">
        <div className="border-b border-border bg-surface px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {block.title}
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              {block.headers.map((header) => (
                <TableHead key={header}>{header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {block.rows.map((row, rowIndex) => (
              <TableRow key={`${block.title}-${rowIndex}`}>
                {row.map((cell, cellIndex) => (
                  <TableCell
                    key={`${rowIndex}-${cellIndex}`}
                    className={cn(cellIndex === 0 ? "font-medium" : "font-mono text-xs")}
                  >
                    {cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-sm border border-border bg-background p-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {block.title}
      </div>
      <div className="flex flex-wrap gap-2">
        {block.links.map((link) => (
          <Link
            key={`${link.href}-${link.label}`}
            href={link.href}
            className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            <span>{link.label}</span>
            <ArrowRight className="h-3 w-3 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export function JyotiMessageView({ message }: { message: AiMessage }) {
  const isUser = message.role === "USER";
  const timeLabel = new Date(message.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-xl rounded-sm border border-foreground bg-foreground px-4 py-2.5 text-sm text-background">
          <div className="flex items-center justify-between gap-4 text-[11px] opacity-75 mb-1">
            <span className="font-mono uppercase">You</span>
            <span className="font-mono">{timeLabel}</span>
          </div>
          <p>{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-sm border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <Sparkles className="h-3 w-3" />
          </span>
          <span className="text-xs font-semibold tracking-tight">Jyoti AI</span>
          <Badge variant="outline">{message.category}</Badge>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          {timeLabel}
        </span>
      </div>

      <p className="text-sm leading-relaxed text-foreground">
        {message.content}
      </p>

      {message.blocks?.map((block, index) => (
        <StructuredBlockView key={`${message.id}-block-${index}`} block={block} />
      ))}

      {message.disclaimer ? (
        <p className="border-t border-border pt-2 text-[11px] text-muted-foreground">
          {message.disclaimer}
        </p>
      ) : null}
    </div>
  );
}
