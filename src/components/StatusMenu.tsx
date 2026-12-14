// STATUS-15 / STATUS-16: click a status badge to pick a status from a small menu.
// The options come from the pure domain/statusMenu; this file only runs them.
import { Check, ChevronDown } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';
import type { Status } from '../domain/schema';
import {
  blockStatusOptions,
  taskStatusOptions,
  type StatusOption,
  type StatusStep,
} from '../domain/statusMenu';
import { t } from '../i18n/core';
import { useClockStore } from '../store/clockStore';
import { useDataStore } from '../store/dataStore';
import { toggleEntry, toggleTask, undeferTask } from './actions';
import { badgeText, STATUS_STYLES } from './statusStyles';
import { focusRing, menuContent } from './ui/styles';

const same = (steps: StatusStep[] | null, ...expected: StatusStep[]) =>
  steps !== null && steps.length === expected.length && steps.every((s, i) => s === expected[i]);

function StatusSwatch({ status }: { status: Status }) {
  return (
    <span
      aria-hidden
      className={`h-3 w-[3px] shrink-0 rounded-sm ${STATUS_STYLES[status].swatch}`}
    />
  );
}

function Options({
  options,
  onPick,
}: {
  options: StatusOption[];
  onPick: (option: StatusOption) => void;
}) {
  return (
    <>
      {options.map((o) => {
        const s = STATUS_STYLES[o.status];
        const disabled = !o.current && o.steps === null;
        return (
          <DropdownMenu.Item
            key={o.status}
            disabled={disabled}
            onSelect={() => {
              if (o.steps) onPick(o);
            }}
            className="flex cursor-default items-start gap-2.5 rounded-md px-2 py-1.5 motion-fast outline-none data-[disabled]:text-fg-4 data-[highlighted]:bg-fill"
          >
            <span className="mt-[3px] flex">
              <StatusSwatch status={o.status} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={disabled ? '' : 'text-fg'}>{s.label}</span>
              {o.hint ? <span className="text-xs leading-4 text-fg-4">{o.hint}</span> : null}
            </span>
            {o.current ? (
              <Check className="mt-0.5 size-4 text-fg-2" aria-label={t('statusMenu.current')} />
            ) : null}
          </DropdownMenu.Item>
        );
      })}
    </>
  );
}

/** The badge itself is the trigger; it keeps COLOR-07 (status as text). */
function Trigger({ status, label, compact }: { status: Status; label: string; compact?: boolean }) {
  const s = STATUS_STYLES[status];
  return (
    <DropdownMenu.Trigger
      aria-label={label}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`group/status inline-flex shrink-0 press items-center gap-0.5 rounded-full py-px text-[11px] leading-4 font-medium motion-fast hover:bg-fill data-[state=open]:bg-fill ${compact ? `px-1.5 ${badgeText(status)}` : `px-2 ${s.badge}`} ${focusRing}`}
    >
      {s.label}
      <ChevronDown
        aria-hidden
        className="size-3 opacity-60 group-hover/status:opacity-100 group-data-[state=open]/status:opacity-100"
      />
    </DropdownMenu.Trigger>
  );
}

function MenuShell({
  status,
  label,
  compact,
  children,
}: {
  status: Status;
  label: string;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <DropdownMenu.Root modal={false}>
      <Trigger status={status} label={label} compact={compact} />
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={`${menuContent} w-64`}
          align="end"
          sideOffset={4}
          collisionPadding={8}
          aria-label={t('statusMenu.menu')}
          onClick={(e) => e.stopPropagation()}
        >
          <DropdownMenu.Label className="px-2 pt-1 pb-1.5 text-xs text-fg-3">
            {t('statusMenu.set')}
          </DropdownMenu.Label>
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** Options are only computed while the menu is open, so the badge costs nothing per tick (PERF-01). */
function TaskOptions({
  taskId,
  onSchedule,
  onDefer,
}: {
  taskId: string;
  onSchedule: () => void;
  onDefer: () => void;
}) {
  const now = useClockStore((s) => s.now);
  const data = useDataStore.getState();
  const options = taskStatusOptions(data, taskId, now);
  const pick = (o: StatusOption) => {
    if (same(o.steps, 'schedule')) return onSchedule();
    if (same(o.steps, 'defer')) return onDefer();
    // Single events keep their usual toasts (EVT-07, EVT-08, EVT-10).
    if (same(o.steps, 'complete') || same(o.steps, 'reopen')) return toggleTask(taskId);
    if (same(o.steps, 'undefer')) return undeferTask(taskId);
    useDataStore.getState().applyStatusSteps(o.steps!, { taskId, entryId: null });
  };
  return <Options options={options} onPick={pick} />;
}

function BlockOptions({ entryId, onDefer }: { entryId: string; onDefer: () => void }) {
  const now = useClockStore((s) => s.now);
  const data = useDataStore.getState();
  const entry = data.scheduleEntries.find((e) => e.id === entryId);
  const options = blockStatusOptions(data, entryId, now);
  const pick = (o: StatusOption) => {
    if (!entry) return;
    if (same(o.steps, 'defer')) return onDefer();
    if (same(o.steps, 'tick')) return toggleEntry(entryId, false);
    if (same(o.steps, 'untick')) return toggleEntry(entryId, true);
    if (same(o.steps, 'undefer')) return undeferTask(entry.taskId);
    useDataStore.getState().applyStatusSteps(o.steps!, { taskId: entry.taskId, entryId });
  };
  return <Options options={options} onPick={pick} />;
}

export function TaskStatusMenu({
  taskId,
  title,
  status,
  onSchedule,
  onDefer,
}: {
  taskId: string;
  title: string;
  status: Status;
  onSchedule: () => void;
  onDefer: () => void;
}) {
  return (
    <MenuShell
      status={status}
      label={t('statusMenu.trigger', { name: title, status: STATUS_STYLES[status].label })}
    >
      <TaskOptions taskId={taskId} onSchedule={onSchedule} onDefer={onDefer} />
    </MenuShell>
  );
}

export function BlockStatusMenu({
  entryId,
  label,
  status,
  onDefer,
  compact,
}: {
  entryId: string;
  /** Names the block for screen readers, e.g. its title and time. */
  label: string;
  status: Status;
  onDefer: () => void;
  compact?: boolean;
}) {
  return (
    <MenuShell
      status={status}
      compact={compact}
      label={t('statusMenu.trigger', { name: label, status: STATUS_STYLES[status].label })}
    >
      <BlockOptions entryId={entryId} onDefer={onDefer} />
    </MenuShell>
  );
}
