import { z } from 'zod';
import type {
  AgentIntent,
  AgentTool,
  ToolEffect,
  ToolPreparation,
} from './agent.types.js';

/** Tool arguments must be a strict object so unknown keys are rejected, not ignored. */
export type ToolParameters = z.ZodObject<z.ZodRawShape, z.core.$strict>;

export interface ToolSpec<TCtx, S extends ToolParameters> {
  name: string;
  description: string;
  effect: ToolEffect;
  /**
   * Arguments the model may supply. Never put principal identifiers (user or
   * organization ids) here: tools take those from the server-built context.
   */
  parameters: S;
  intent?: AgentIntent;
  navigationTarget?: string;
  /**
   * Set when the result does not change during a conversation (e.g. the
   * user's own profile), so it is remembered instead of fetched every turn.
   */
  reusable?: boolean;
  /** User-facing progress text shown while the tool runs, e.g. "Finding donation camps in Pune". */
  actionLabel: (args: z.output<S>) => string;
  isAvailable?: (ctx: TCtx) => boolean;
  execute: (args: z.output<S>, ctx: TCtx) => Promise<unknown>;
}

/**
 * Builds an agent tool whose arguments are validated against its strict
 * schema, so unknown keys (e.g. an injected `userId`) are rejected.
 */
export function defineTool<TCtx, S extends ToolParameters>(
  spec: ToolSpec<TCtx, S>,
): AgentTool<TCtx> {
  const schema = spec.parameters;
  const inputSchema = z.toJSONSchema(schema, { io: 'input' }) as Record<
    string,
    unknown
  >;
  delete inputSchema['$schema'];

  return {
    name: spec.name,
    description: spec.description,
    effect: spec.effect,
    intent: spec.intent,
    navigationTarget: spec.navigationTarget,
    reusable: spec.reusable ?? false,
    inputSchema,
    isAvailable: (ctx) => spec.isAvailable?.(ctx) ?? true,
    prepare(rawArgs): ToolPreparation<TCtx> {
      const parsed = schema.safeParse(rawArgs);
      if (!parsed.success) {
        return { ok: false, error: z.prettifyError(parsed.error) };
      }
      const args = parsed.data;
      return {
        ok: true,
        call: {
          args,
          label: spec.actionLabel(args),
          run: (ctx) => spec.execute(args, ctx),
        },
      };
    },
  };
}
