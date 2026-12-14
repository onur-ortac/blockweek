// Field editors shared by the chip popovers (LIST-14) and the Details popover.
import { dateInputLang, t } from '../../i18n/core';
import { Check, ChevronDown, X } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState, type KeyboardEvent } from 'react';
import { ESTIMATE_PRESETS, parseEstimate } from '../../domain/estimate';
import { formatDuration } from '../../domain/format';
import { sortByOrder } from '../../domain/order';
import { nextCategoryColor } from '../../domain/categoryColor';
import type { CategoryColor, Priority, Task } from '../../domain/schema';
import { useOverlayStore } from '../../store/overlayStore';
import { useDataStore } from '../../store/dataStore';
import {
  CATEGORY_COLORS,
  CATEGORY_DOT,
  PRIORITY_FLAG,
  PRIORITY_LABEL,
  PRIORITY_ORDER,
  PRIORITY_SHORT,
} from '../categoryStyles';
import { Flag } from 'lucide-react';
import { btn, focusRing, input, menuItem, popoverContent } from '../ui/styles';

type TaskField = Pick<Task, 'id'>;

const pickRow = `${menuItem} w-full justify-between`;

/** LAYOUT-05a: create a category in place, with its colour. */
function NewCategoryRow({ onCreate }: { onCreate: (name: string, color: CategoryColor) => void }) {
  const categories = useDataStore((s) => s.categories);
  const [name, setName] = useState('');
  const [color, setColor] = useState<CategoryColor | null>(null);
  const shown = color ?? nextCategoryColor(categories);
  const submit = () => {
    const text = name.trim();
    if (text === '') return;
    onCreate(text, shown);
    setName('');
    setColor(null);
  };
  return (
    <div className="mt-1 border-t border-line px-1 pt-2">
      <div className="flex items-center gap-2">
        <span className={`size-2.5 shrink-0 rounded-full ${CATEGORY_DOT[shown]}`} aria-hidden />
        <input
          aria-label={t('cat.newField')}
          placeholder={t('cat.newPlaceholder')}
          className="min-w-0 flex-1 bg-transparent py-1 text-sm text-fg outline-none placeholder:text-fg-4"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            // Keep typing inside the picker; Enter creates.
            e.stopPropagation();
            if (e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
          }}
        />
        <button
          type="button"
          className={`${btn} px-2 py-0.5 text-xs`}
          disabled={name.trim() === ''}
          onClick={submit}
        >
          {t('field.create')}
        </button>
      </div>
      {name.trim() !== '' ? (
        <div
          className="mt-2 flex gap-1.5 pl-[18px]"
          role="radiogroup"
          aria-label={t('field.colour')}
        >
          {CATEGORY_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === shown}
              aria-label={t(`colour.${c}`)}
              title={t(`colour.${c}`)}
              className={`size-3.5 rounded-full ${CATEGORY_DOT[c]} ${focusRing} ${c === shown ? 'ring-2 ring-fg ring-offset-2 ring-offset-surface' : ''}`}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** A category list with "Uncategorized", the user's categories and an inline "New category". */
export function CategoryList({
  value,
  onPick,
  onCreate,
}: {
  value: string | null;
  onPick: (categoryId: string | null) => void;
  onCreate: (name: string, color: CategoryColor) => void;
}) {
  const categories = useDataStore((s) => s.categories);
  const setManageOpen = useOverlayStore((s) => s.setManageCategoriesOpen);
  return (
    <div className="flex flex-col">
      <ul className="flex flex-col" aria-label={t('details.category')}>
        <li>
          <button type="button" className={pickRow} onClick={() => onPick(null)}>
            <span className="flex items-center gap-2 text-fg-3">
              <span className="size-2.5 rounded-full border border-line-2" aria-hidden />
              {t('cat.uncategorized')}
            </span>
            {value === null ? <Check className="size-4" aria-label={t('field.selected')} /> : null}
          </button>
        </li>
        {sortByOrder(categories).map((c) => (
          <li key={c.id}>
            <button type="button" className={pickRow} onClick={() => onPick(c.id)}>
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={`size-2.5 shrink-0 rounded-full ${CATEGORY_DOT[c.color]}`}
                  aria-hidden
                />
                <span className="truncate">{c.name}</span>
              </span>
              {value === c.id ? (
                <Check className="size-4" aria-label={t('field.selected')} />
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      <NewCategoryRow onCreate={onCreate} />
      {categories.length > 0 ? (
        <button
          type="button"
          className={`${pickRow} mt-1 text-xs text-fg-3`}
          onClick={() => setManageOpen(true)}
        >
          {t('field.editCategories')}
        </button>
      ) : null}
    </div>
  );
}

export function CategoryPicker({
  task,
  onDone,
}: {
  task: TaskField & Pick<Task, 'categoryId'>;
  onDone?: () => void;
}) {
  const updateTask = useDataStore((s) => s.updateTask);
  const addCategory = useDataStore((s) => s.addCategory);
  return (
    <CategoryList
      value={task.categoryId}
      onPick={(categoryId) => {
        updateTask(task.id, { categoryId });
        onDone?.();
      }}
      onCreate={(name, color) => {
        addCategory({ name, color }, task.id);
        onDone?.();
      }}
    />
  );
}

/** PRIO-02: ↑ ↓ move between the options; Enter picks the focused one. */
function moveFocus(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')];
  if (items.length === 0) return;
  e.preventDefault();
  const at = items.indexOf(document.activeElement as HTMLButtonElement);
  const step = e.key === 'ArrowDown' ? 1 : -1;
  const next = at === -1 ? 0 : (at + step + items.length) % items.length;
  items[next]!.focus();
}

/** LIST-15 / PRIO-01: None plus the priorities, highest first. */
export function PriorityList({
  value,
  onPick,
}: {
  value: Priority | null;
  onPick: (priority: Priority | null) => void;
}) {
  return (
    <ul className="flex flex-col" aria-label={t('details.priority')} onKeyDown={moveFocus}>
      <li>
        <button
          type="button"
          className={pickRow}
          data-selected={value === null || undefined}
          onClick={() => onPick(null)}
        >
          <span className="text-fg-2">{t('priority.none')}</span>
          {value === null ? <Check className="size-4" aria-label={t('field.selected')} /> : null}
        </button>
      </li>
      {[...PRIORITY_ORDER].reverse().map((p) => (
        <li key={p}>
          <button
            type="button"
            className={pickRow}
            data-selected={value === p || undefined}
            onClick={() => onPick(p)}
          >
            <span className="flex items-center gap-2">
              <Flag className={`size-3.5 ${PRIORITY_FLAG[p]}`} aria-hidden />
              {PRIORITY_LABEL[p]}
            </span>
            {value === p ? <Check className="size-4" aria-label={t('field.selected')} /> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PriorityPicker({
  task,
  onDone,
}: {
  task: TaskField & Pick<Task, 'priority'>;
  onDone?: () => void;
}) {
  const updateTask = useDataStore((s) => s.updateTask);
  return (
    <PriorityList
      value={task.priority}
      onPick={(priority) => {
        updateTask(task.id, { priority });
        onDone?.();
      }}
    />
  );
}

/** PRIO-01 / PRIO-03: a priority field that opens PriorityList. */
export function PriorityButton({
  value,
  onChange,
  label: ariaLabel,
  variant,
  className = '',
  textClassName = '',
  id,
}: {
  value: Priority | null;
  onChange: (priority: Priority | null) => void;
  label: string;
  /** `field`: a form field (Details). `quiet`: the quick add flag (PRIO-01). */
  variant: 'field' | 'quiet';
  className?: string;
  /** RESP-04: lets a narrow quick add row hide the text and keep the flag. */
  textClassName?: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const name = value ? PRIORITY_LABEL[value] : t('priority.none');
  const trigger =
    variant === 'field'
      ? `${input} flex items-center gap-2 text-left`
      : `motion-fast flex items-center gap-1.5 rounded-lg bg-fill px-2.5 py-1.5 text-sm text-fg ${focusRing}`;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        aria-label={`${ariaLabel}: ${name}`}
        title={variant === 'quiet' ? ariaLabel : undefined}
        className={`${trigger} ${className}`}
      >
        <Flag
          className={`size-3.5 shrink-0 ${value ? PRIORITY_FLAG[value] : 'text-fg-4'}`}
          aria-hidden
        />
        {variant === 'field' ? (
          <>
            <span className={`min-w-0 flex-1 truncate ${value ? '' : 'text-fg-3'}`}>{name}</span>
            <ChevronDown className="size-3.5 shrink-0 text-fg-4" aria-hidden />
          </>
        ) : value ? (
          <span className={`whitespace-nowrap ${textClassName}`}>{PRIORITY_SHORT[value]}</span>
        ) : null}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-sheet=""
          className={`${popoverContent} w-48 p-1`}
          sideOffset={4}
          align="start"
          collisionPadding={8}
          onOpenAutoFocus={(e) => {
            // PRIO-02: start on the chosen value.
            e.preventDefault();
            const root = e.currentTarget as HTMLElement;
            const chosen = root.querySelector<HTMLButtonElement>('button[data-selected]');
            (chosen ?? root.querySelector<HTMLButtonElement>('button'))?.focus();
          }}
        >
          <PriorityList
            value={value}
            onPick={(priority) => {
              onChange(priority);
              setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function DueField({ task }: { task: TaskField & Pick<Task, 'dueDate'> }) {
  const updateTask = useDataStore((s) => s.updateTask);
  return (
    <div className="flex items-center gap-2">
      <input
        type="date"
        lang={dateInputLang()}
        aria-label={t('details.due')}
        className={input}
        value={task.dueDate ?? ''}
        onChange={(e) => updateTask(task.id, { dueDate: e.target.value || null })}
      />
      {task.dueDate !== null ? (
        <button
          type="button"
          className={btn}
          aria-label={t('field.clearDue')}
          onClick={() => updateTask(task.id, { dueDate: null })}
        >
          {t('common.clear')}
        </button>
      ) : null}
    </div>
  );
}

/** LIST-16: presets and free input (`90`, `1h30`, `1.5h`, `45m`). */
export function EstimateField({
  task,
  onDone,
}: {
  task: TaskField & Pick<Task, 'estimatedMinutes'>;
  onDone?: () => void;
}) {
  const updateTask = useDataStore((s) => s.updateTask);
  const [text, setText] = useState(
    task.estimatedMinutes === null ? '' : formatDuration(task.estimatedMinutes),
  );
  const parsed = parseEstimate(text);
  const invalid = text.trim() !== '' && parsed === null;

  const apply = (minutes: number | null) => {
    updateTask(task.id, { estimatedMinutes: minutes });
    onDone?.();
  };
  const submit = () => {
    if (text.trim() === '') apply(null);
    else if (parsed !== null) apply(parsed);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1">
        {ESTIMATE_PRESETS.map((m) => (
          <button
            key={m}
            type="button"
            className={`${btn} px-2 py-1 text-xs ${task.estimatedMinutes === m ? 'border-indigo-400' : ''}`}
            aria-pressed={task.estimatedMinutes === m}
            onClick={() => apply(m)}
          >
            {formatDuration(m)}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          aria-label={t('details.estimate')}
          aria-invalid={invalid}
          placeholder={t('field.estimatePlaceholder')}
          className={`${input} ${invalid ? 'border-red-500' : ''}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
          onBlur={submit}
        />
        {task.estimatedMinutes !== null ? (
          <button type="button" className={btn} onClick={() => apply(null)}>
            {t('common.clear')}
          </button>
        ) : null}
      </div>
      {invalid ? (
        <p className="text-xs text-danger" role="alert">
          {t('field.durationHelp')}
        </p>
      ) : null}
    </div>
  );
}

/** LIST-17: free text, multiple. */
export function TagsField({ task }: { task: TaskField & Pick<Task, 'tags'> }) {
  const updateTask = useDataStore((s) => s.updateTask);
  const [text, setText] = useState('');

  const add = () => {
    const incoming = text
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;
    const known = new Set(task.tags.map((t) => t.toLowerCase()));
    const fresh = incoming.filter((t) => {
      const key = t.toLowerCase();
      if (known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (fresh.length > 0) updateTask(task.id, { tags: [...task.tags, ...fresh] });
    setText('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {task.tags.length > 0 ? (
        <ul className="flex flex-wrap gap-1" aria-label={t('details.tags')}>
          {task.tags.map((tag) => (
            <li
              key={tag}
              className="flex items-center gap-1 rounded-full border border-line-2 bg-fill py-0.5 pr-1 pl-2 text-xs"
            >
              {tag}
              <button
                type="button"
                className={`rounded-full p-0.5 text-fg-3 hover:text-fg ${focusRing}`}
                aria-label={t('field.removeTag', { name: tag })}
                onClick={() => updateTask(task.id, { tags: task.tags.filter((t) => t !== tag) })}
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        aria-label={t('field.addTag')}
        placeholder={t('field.addTagPlaceholder')}
        className={input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        onBlur={add}
      />
    </div>
  );
}

/** A compact category field: shows the current category, opens CategoryList. */
export function CategoryButton({
  value,
  onChange,
  onCreate,
  label: ariaLabel,
  className = '',
  textClassName = '',
  id,
}: {
  value: string | null;
  onChange: (categoryId: string | null) => void;
  /** Creates the category and returns its id. */
  onCreate: (name: string, color: CategoryColor) => string;
  label: string;
  className?: string;
  /** RESP-04: lets a narrow quick add row hide the name and keep the dot. */
  textClassName?: string;
  id?: string;
}) {
  const categories = useDataStore((s) => s.categories);
  const [open, setOpen] = useState(false);
  const current = categories.find((c) => c.id === value) ?? null;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        aria-label={`${ariaLabel}: ${current?.name ?? t('cat.uncategorized')}`}
        className={`${input} flex items-center gap-2 text-left ${className}`}
      >
        {current ? (
          <span
            className={`size-2.5 shrink-0 rounded-full ${CATEGORY_DOT[current.color]}`}
            aria-hidden
          />
        ) : (
          <span className="size-2.5 shrink-0 rounded-full border border-line-2" aria-hidden />
        )}
        <span
          className={`min-w-0 flex-1 truncate ${current ? '' : 'text-fg-3'} ${textClassName}`}
          title={current?.name}
        >
          {current?.name ?? t('cat.uncategorized')}
        </span>
        <ChevronDown className={`size-3.5 shrink-0 text-fg-4 ${textClassName}`} aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-sheet=""
          className={popoverContent}
          sideOffset={4}
          align="start"
          collisionPadding={8}
        >
          <CategoryList
            value={value}
            onPick={(categoryId) => {
              onChange(categoryId);
              setOpen(false);
            }}
            onCreate={(name, color) => {
              onChange(onCreate(name, color));
              setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
