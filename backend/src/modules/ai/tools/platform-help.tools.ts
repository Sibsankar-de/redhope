import { z } from 'zod';
import type { AgentTool } from '../agent/agent.types.js';
import { defineTool } from '../agent/define-tool.js';
import { matchFaq, matchNavigation } from '../domain/jyoti-knowledge.js';

export function createPlatformHelpTools<TCtx>(): AgentTool<TCtx>[] {
  return [
    defineTool({
      name: 'lookup_blood_donation_knowledge',
      reusable: true,
      description:
        "Look up RedHope's curated answers about blood donation (eligibility, frequency, compatibility, safety) and where a feature lives in the app.",
      effect: 'read',
      actionLabel: () => 'Checking blood donation guidance',
      intent: 'FAQ',
      parameters: z.strictObject({
        question: z.string().trim().min(2).max(500),
      }),
      execute: async (args, _ctx: TCtx) => {
        const faq = matchFaq(args.question);
        const nav = matchNavigation(args.question);
        return {
          faq: faq ? { topic: faq.id, answer: faq.answer } : null,
          appScreen: nav
            ? { screen: nav.label, description: nav.description, target: nav.target }
            : null,
        };
      },
    }),
  ];
}
