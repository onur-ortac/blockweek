import { describe, expect, it } from 'vitest';
import { at, makeData, makeEntry, makeTask } from '../test/fixtures';
import { blockStatus, taskStatus } from './status';
import {
  applyStatusSteps,
  blockStatusOptions,
  startableEntry,
  taskStatusOptions,
  type StatusOption,
} from './statusMenu';
import type { DataContent, Status } from './schema';

const NOW = at('2026-10-21', '12:00'); // Wednesday
const pick = (options: StatusOption[], status: Status) => options.find((o) => o.status === status)!;

/** Every offered option must really lead to its status (section 4 stays the only truth). */
function expectOptionsConsistent(data: DataContent, taskId: string, entryId: string | null) {
  const options =
    entryId === null
      ? taskStatusOptions(data, taskId, NOW)
      : blockStatusOptions(data, entryId, NOW);
  for (const o of options) {
    if (!o.steps || o.steps.includes('schedule')) continue;
    const next = applyStatusSteps(data, o.steps, { taskId, entryId }, NOW);
    const task = next.tasks.find((t) => t.id === taskId)!;
    const status =
      entryId === null
        ? taskStatus(
            task,
            next.scheduleEntries.filter((e) => e.taskId === taskId),
            NOW,
          )
        : blockStatus(
            next.scheduleEntries.find((e) => e.id === entryId)!,
            task,
            NOW,
          );
    expect(status, `${o.status} via ${o.steps.join('+')}`).toBe(o.status);
  }
}

describe('STATUS-15: task status menu', () => {
  it('a Backlog task offers Planned through Schedule…, Done and Deferred', () => {
    const data = makeData({ tasks: [makeTask()] });
    const options = taskStatusOptions(data, 't1', NOW);
    expect(pick(options, 'backlog').current).toBe(true);
    expect(pick(options, 'planned').steps).toEqual(['schedule']);
    expect(pick(options, 'done').steps).toEqual(['complete']);
    expect(pick(options, 'deferred').steps).toEqual(['defer']);
    expect(pick(options, 'in-progress').steps).toBeNull();
    expect(pick(options, 'overdue').steps).toBeNull();
    expectOptionsConsistent(data, 't1', null);
  });

  it('a Done task without blocks goes back to Backlog by reopening it (EVT-06)', () => {
    const data = makeData({ tasks: [makeTask({ completedAt: NOW.toISOString() })] });
    const options = taskStatusOptions(data, 't1', NOW);
    expect(pick(options, 'backlog').steps).toEqual(['reopen']);
    expect(pick(options, 'deferred').steps).toBeNull();
    expect(pick(options, 'deferred').hint).toBe('Reopen it first');
    expectOptionsConsistent(data, 't1', null);
  });

  it('a task with blocks cannot return to Backlog', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry({ date: '2026-10-22' })],
    });
    const options = taskStatusOptions(data, 't1', NOW);
    expect(pick(options, 'planned').current).toBe(true);
    expect(pick(options, 'backlog').steps).toBeNull();
    expect(pick(options, 'done').steps).toEqual(['complete']);
    expectOptionsConsistent(data, 't1', null);
  });

  it('In progress starts today’s block (EVT-03)', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ id: 'later', date: '2026-10-21', startMinute: 900 }),
        makeEntry({ id: 'next', date: '2026-10-23', startMinute: 600 }),
      ],
    });
    const options = taskStatusOptions(data, 't1', NOW);
    expect(pick(options, 'in-progress').steps).toEqual(['start']);
    expect(startableEntry(data, 't1', NOW)?.id).toBe('later');
    expectOptionsConsistent(data, 't1', null);
  });

  it('a manually started task goes back to Planned by stopping it (EVT-04)', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [
        makeEntry({ date: '2026-10-21', startMinute: 900, startedAt: NOW.toISOString() }),
      ],
    });
    const options = taskStatusOptions(data, 't1', NOW);
    expect(pick(options, 'in-progress').current).toBe(true);
    expect(pick(options, 'planned').steps).toEqual(['stop']);
    expectOptionsConsistent(data, 't1', null);
  });

  it('a deferred task is undeferred to its derived status (EVT-10)', () => {
    const data = makeData({
      tasks: [makeTask({ deferredAt: NOW.toISOString() })],
      scheduleEntries: [makeEntry({ date: '2026-10-23' })],
    });
    const options = taskStatusOptions(data, 't1', NOW);
    expect(pick(options, 'deferred').current).toBe(true);
    expect(pick(options, 'planned').steps).toEqual(['undefer']);
    expectOptionsConsistent(data, 't1', null);
  });

  it('Overdue is never picked; it comes from the clock (STATUS-08)', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry({ date: '2026-10-19' })],
    });
    const options = taskStatusOptions(data, 't1', NOW);
    expect(pick(options, 'overdue').current).toBe(true);
    expect(pick(options, 'planned').steps).toBeNull();
    expect(pick(options, 'planned').hint).toBe('Move its overdue blocks first');
    expectOptionsConsistent(data, 't1', null);
  });
});

describe('STATUS-16: block status menu', () => {
  it('a future block can be done or deferred, not started (EVT-03)', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry({ date: '2026-10-23' })],
    });
    const options = blockStatusOptions(data, 'e1', NOW);
    expect(pick(options, 'planned').current).toBe(true);
    expect(pick(options, 'done').steps).toEqual(['tick']);
    expect(pick(options, 'in-progress').steps).toBeNull();
    expect(pick(options, 'deferred').hint).toBe('Applies to the whole task');
    expectOptionsConsistent(data, 't1', 'e1');
  });

  it('a done block reopens by unticking (EVT-02)', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry({ date: '2026-10-23', completedAt: NOW.toISOString() })],
    });
    const options = blockStatusOptions(data, 'e1', NOW);
    expect(pick(options, 'planned').steps).toEqual(['untick']);
    expectOptionsConsistent(data, 't1', 'e1');
  });

  it('an overdue block can be started or ticked', () => {
    const data = makeData({
      tasks: [makeTask()],
      scheduleEntries: [makeEntry({ date: '2026-10-20' })],
    });
    const options = blockStatusOptions(data, 'e1', NOW);
    expect(pick(options, 'overdue').current).toBe(true);
    expect(pick(options, 'in-progress').steps).toEqual(['start']);
    expect(pick(options, 'done').steps).toEqual(['tick']);
    expectOptionsConsistent(data, 't1', 'e1');
  });
});
