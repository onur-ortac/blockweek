import { beforeEach, describe, expect, it } from 'vitest';
import { useDragStore } from './dragStore';

const move = (startMinute: number | null) =>
  ({
    kind: 'move',
    entryId: 'e1',
    placement: { date: '2026-10-19', startMinute },
    duration: 60,
  }) as const;

describe('dragStore', () => {
  beforeEach(() => useDragStore.getState().end());

  it('KEY-06: tracks whether a drag is in progress', () => {
    useDragStore.getState().start('Task');
    expect(useDragStore.getState()).toMatchObject({ dragging: true, title: 'Task' });
    useDragStore.getState().end();
    expect(useDragStore.getState()).toMatchObject({ dragging: false, preview: null });
  });

  it('DROP-02: keeps the preview object while the slot does not change', () => {
    useDragStore.getState().start('Task');
    useDragStore.getState().update(move(600), 'grid:2026-10-19');
    const first = useDragStore.getState().preview;
    expect(first).toEqual({ date: '2026-10-19', startMinute: 600, duration: 60 });
    useDragStore.getState().update(move(600), 'grid:2026-10-19');
    expect(useDragStore.getState().preview).toBe(first);
    useDragStore.getState().update(move(615), 'grid:2026-10-19');
    expect(useDragStore.getState().preview?.startMinute).toBe(615);
  });

  it('a reorder or no action has no calendar preview', () => {
    useDragStore.getState().start('Task');
    useDragStore.getState().update({ kind: 'reorder', taskId: 'a', overTaskId: 'b' }, null);
    expect(useDragStore.getState().preview).toBeNull();
  });
});
