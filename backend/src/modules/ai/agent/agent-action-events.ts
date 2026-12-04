import type { AgentStepStart, AgentToolStep, ToolStepStatus } from './agent.types.js';

export type ActionEventStatus = 'running' | 'done' | 'failed' | 'needs_confirmation';

/**
 * What clients see of a tool call: a curated label and a status. Tool names,
 * arguments and results never leave the server.
 */
export interface ActionEvent {
  id: string;
  label: string;
  status: ActionEventStatus;
}

const STATUS_BY_STEP: Record<ToolStepStatus, ActionEventStatus> = {
  success: 'done',
  failed: 'failed',
  awaiting_confirmation: 'needs_confirmation',
};

export function actionStarted(start: AgentStepStart): ActionEvent {
  return { id: start.id, label: start.label, status: 'running' };
}

export function actionFinished(step: AgentToolStep): ActionEvent {
  return { id: step.id, label: step.label, status: STATUS_BY_STEP[step.status] };
}
