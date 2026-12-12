// STATUS-15 / STATUS-16: the status menu. Statuses stay derived (DATA-03); picking
// one runs the section 4 events that lead to it. An option is offered only when
// simulating those events really yields that status, so the menu can never
// disagree with blockStatus / taskStatus. Pure; `now` is a parameter (TIME-02).
import * as ev from './events';
import { toISODate } from './dates';
import type { DataContent, ScheduleEntry, Status } from './schema';
import { blockStatus, taskStatus } from './status';

/** One event of section 4. `defer` and `schedule` need a dialog, so they run alone. */
export type StatusStep =
  'complete' | 'reopen' | 'tick' | 'untick' | 'start' | 'stop' | 'undefer' | 'defer' | 'schedule';

export interface StatusOption {
  status: Status;
  current: boolean;
  /** Events that produce this status, or null when it cannot be picked. */
  steps: StatusStep[] | null;
  /** Why the option is disabled, or what picking it does. */
  hint: string | null;
}

export const TASK_MENU_STATUSES: Status[] = [
  'backlog',
  'planned',
  'in-progress',
  'done',
  'deferred',
  'overdue',
];
export const BLOCK_MENU_STATUSES: Status[] = [
  'planned',
  'in-progress',
  'done',
  'deferred',
  'overdue',
];

const DIALOG_STEPS: StatusStep[] = ['defer', 'schedule'];

const entriesOf = (data: DataContent, taskId: string): ScheduleEntry[] =>
  data.scheduleEntries.filter((e) => e.taskId === taskId);

/** The block a task-level Start applies to: the earliest startable one today, else the latest earlier one. */
export function startableEntry(data: DataContent, taskId: string, now: Date): ScheduleEntry | null {
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return null;
  const today = toISODate(now);
  const startable = entriesOf(data, taskId)
    .filter((e) => ev.canStartEntry(e, task, now))
    .sort(
      (a, b) =>
        Number(b.date === today) - Number(a.date === today) ||
        // SUB-03: unscheduled entries (date null) come last.
        (a.date === today ? 0 : (b.date ?? '').localeCompare(a.date ?? '')) ||
        (a.startMinute ?? -1) - (b.startMinute ?? -1),
    );
  return startable[0] ?? null;
}

/** Applies status steps for a task (`entryId` null) or a single block. */
export function applyStatusSteps(
  data: DataContent,
  steps: readonly StatusStep[],
  target: { taskId: string; entryId: string | null },
  now: Date,
): DataContent {
  let d = data;
  for (const step of steps) {
    switch (step) {
      case 'complete':
        d = ev.completeTask(d, target.taskId, now).data;
        break;
      case 'reopen':
        d = ev.reopenTask(d, target.taskId).data;
        break;
      case 'tick':
        if (target.entryId) d = ev.tickEntry(d, target.entryId, now);
        break;
      case 'untick':
        if (target.entryId) d = ev.untickEntry(d, target.entryId);
        break;
      case 'start': {
        const id = target.entryId ?? startableEntry(d, target.taskId, now)?.id;
        if (id) d = ev.startEntry(d, id, now);
        break;
      }
      case 'stop': {
        const ids = target.entryId
          ? [target.entryId]
          : entriesOf(d, target.taskId)
              .filter(ev.canStopEntry)
              .map((e) => e.id);
        for (const id of ids) d = ev.stopEntry(d, id);
        break;
      }
      case 'undefer':
        d = ev.undeferTask(d, target.taskId, now).data;
        break;
      case 'defer':
        d = ev.deferTask(d, target.taskId, now);
        break;
      case 'schedule':
        break;
    }
  }
  return d;
}

function statusOf(data: DataContent, taskId: string, entryId: string | null, now: Date): Status {
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return 'backlog';
  if (entryId === null) return taskStatus(task, entriesOf(data, taskId), now);
  const entry = data.scheduleEntries.find((e) => e.id === entryId);
  return entry ? blockStatus(entry, task, now) : 'backlog';
}

/** Shortest sequence of steps (at most two) that turns the current status into `wanted`. */
function findSteps(
  data: DataContent,
  candidates: readonly StatusStep[],
  target: { taskId: string; entryId: string | null },
  wanted: Status,
  now: Date,
): StatusStep[] | null {
  const plain = candidates.filter((s) => !DIALOG_STEPS.includes(s));
  const sequences: StatusStep[][] = [
    ...candidates.map((s) => [s]),
    ...plain.flatMap((a) => plain.filter((b) => b !== a).map((b) => [a, b])),
  ];
  for (const steps of sequences) {
    const next = applyStatusSteps(data, steps, target, now);
    if (next === data) continue;
    if (statusOf(next, target.taskId, target.entryId, now) === wanted) return steps;
  }
  return null;
}

function disabledHint(wanted: Status, current: Status, hasEntries: boolean, block: boolean) {
  if (wanted === 'overdue') return 'Set by the clock when a block’s time has passed';
  if (current === 'done' && wanted === 'deferred') return 'Reopen it first';
  if (wanted === 'backlog' && hasEntries) return 'Has blocks on the calendar. Delete them first';
  if (wanted === 'in-progress') return 'Start works on blocks dated today or earlier';
  if (wanted === 'planned' && current === 'overdue')
    return block ? 'Move it to today or a later day' : 'Move its overdue blocks first';
  if (wanted === 'planned' && current === 'in-progress')
    return block ? 'Its time is now. Move it to plan it later' : 'Some blocks are running or done';
  return 'Not available right now';
}

/** STATUS-15: status menu of a task in the list. */
export function taskStatusOptions(data: DataContent, taskId: string, now: Date): StatusOption[] {
  const target = { taskId, entryId: null };
  const current = statusOf(data, taskId, null, now);
  const hasEntries = entriesOf(data, taskId).length > 0;
  const candidates: StatusStep[] = ['complete', 'reopen', 'undefer', 'start', 'stop', 'defer'];
  return TASK_MENU_STATUSES.map((status) => {
    if (status === current) return { status, current: true, steps: null, hint: null };
    if (status === 'planned' && !hasEntries) {
      return current === 'deferred'
        ? { status, current: false, steps: null, hint: 'Undefer it first' }
        : { status, current: false, steps: ['schedule'], hint: 'Pick a day and time' };
    }
    const steps = status === 'overdue' ? null : findSteps(data, candidates, target, status, now);
    return {
      status,
      current: false,
      steps,
      hint: steps
        ? status === 'deferred'
          ? 'Optionally until a date'
          : null
        : disabledHint(status, current, hasEntries, false),
    };
  });
}

/** STATUS-16: status menu of one block (calendar popover and list sub-row). */
export function blockStatusOptions(data: DataContent, entryId: string, now: Date): StatusOption[] {
  const entry = data.scheduleEntries.find((e) => e.id === entryId);
  if (!entry) return [];
  const target = { taskId: entry.taskId, entryId };
  const current = statusOf(data, entry.taskId, entryId, now);
  const candidates: StatusStep[] = ['tick', 'untick', 'start', 'stop', 'undefer', 'defer'];
  return BLOCK_MENU_STATUSES.map((status) => {
    if (status === current) return { status, current: true, steps: null, hint: null };
    const steps = status === 'overdue' ? null : findSteps(data, candidates, target, status, now);
    return {
      status,
      current: false,
      steps,
      hint: steps
        ? steps.includes('defer') || steps.includes('undefer')
          ? 'Applies to the whole task'
          : null
        : disabledHint(status, current, true, true),
    };
  });
}
