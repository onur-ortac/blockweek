// LAYOUT-05: add, rename, colour, reorder, delete (DATA-10).
import { t } from '../../i18n/core';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { sortByOrder } from '../../domain/order';
import type { Category, CategoryColor } from '../../domain/schema';
import { useDataStore } from '../../store/dataStore';
import { useOverlayStore } from '../../store/overlayStore';
import { undoToast } from '../actions';
import { CATEGORY_COLORS, CATEGORY_DOT } from '../categoryStyles';
import { ConfirmDialog, Modal } from '../ui/Modal';
import { btnPrimary, focusRing, iconBtn, input } from '../ui/styles';
import { useFlip } from '../ui/useFlip';

function ColorSwatches({
  value,
  onChange,
  name,
}: {
  value: CategoryColor;
  onChange: (c: CategoryColor) => void;
  name: string;
}) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label={t('cat.colourOf', { name })}>
      {CATEGORY_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={c === value}
          aria-label={t(`colour.${c}`)}
          title={t(`colour.${c}`)}
          className={`size-5 rounded-full ${CATEGORY_DOT[c]} ${focusRing} ${c === value ? 'ring-2 ring-fg ring-offset-2 ring-offset-surface' : ''}`}
          onClick={() => onChange(c)}
        />
      ))}
    </div>
  );
}

function CategoryRow({
  category,
  index,
  count,
  taskCount,
  onDelete,
}: {
  category: Category;
  index: number;
  count: number;
  taskCount: number;
  onDelete: () => void;
}) {
  const updateCategory = useDataStore((s) => s.updateCategory);
  const reorderCategory = useDataStore((s) => s.reorderCategory);
  const [name, setName] = useState(category.name);

  const commit = () => {
    const next = name.trim();
    if (next === '') setName(category.name);
    else if (next !== category.name) updateCategory(category.id, { name: next });
  };

  return (
    <li data-flip-key={category.id} className="rounded-xl bg-fill/50 px-3 py-2">
      <div className="flex items-center gap-2">
        <input
          aria-label={t('cat.nameOf', { name: category.name })}
          className={input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
          }}
        />
        <button
          type="button"
          className={iconBtn}
          aria-label={t('cat.up', { name: category.name })}
          disabled={index === 0}
          onClick={() => reorderCategory(category.id, index - 1)}
        >
          <ArrowUp className="size-4" />
        </button>
        <button
          type="button"
          className={iconBtn}
          aria-label={t('cat.down', { name: category.name })}
          disabled={index === count - 1}
          onClick={() => reorderCategory(category.id, index + 1)}
        >
          <ArrowDown className="size-4" />
        </button>
        <button
          type="button"
          className={`${iconBtn} hover:text-danger`}
          aria-label={t('cat.delete', { name: category.name })}
          onClick={onDelete}
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <ColorSwatches
          name={category.name}
          value={category.color}
          onChange={(color) => updateCategory(category.id, { color })}
        />
        <span className="text-xs text-fg-3">
          {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
        </span>
      </div>
    </li>
  );
}

export function ManageCategoriesDialog() {
  const open = useOverlayStore((s) => s.manageCategoriesOpen);
  const setOpen = useOverlayStore((s) => s.setManageCategoriesOpen);
  const categories = useDataStore((s) => s.categories);
  const tasks = useDataStore((s) => s.tasks);
  const addCategory = useDataStore((s) => s.addCategory);
  const deleteCategory = useDataStore((s) => s.deleteCategory);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<CategoryColor>('sky');
  const [pending, setPending] = useState<Category | null>(null);

  const sorted = sortByOrder(categories);
  // MOTION-12: categories glide when added, moved up or down, or deleted.
  const flipRoot = useFlip(open);
  const countFor = (id: string) => tasks.filter((t) => t.categoryId === id).length;
  const pendingCount = pending ? countFor(pending.id) : 0;

  const add = () => {
    const name = newName.trim();
    if (name === '') return;
    addCategory({ name, color: newColor });
    setNewName('');
  };

  return (
    <>
      <Modal resize="categories" open={open} onOpenChange={setOpen} title={t('cat.title')}>
        <ul ref={flipRoot} className="flex flex-col gap-2">
          {sorted.map((c, i) => (
            <CategoryRow
              key={c.id}
              category={c}
              index={i}
              count={sorted.length}
              taskCount={countFor(c.id)}
              onDelete={() => setPending(c)}
            />
          ))}
        </ul>
        {sorted.length === 0 ? (
          <p className="anim-fade-in mb-2 text-sm text-fg-3">{t('cat.empty')}</p>
        ) : null}

        <form
          className="mt-3 flex flex-col gap-2 rounded-lg border border-dashed border-line-2 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <div className="flex gap-2">
            <input
              aria-label={t('cat.newField')}
              placeholder={t('cat.newPlaceholder')}
              className={input}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button type="submit" className={btnPrimary} disabled={newName.trim() === ''}>
              <Plus className="size-4" aria-hidden />
              {t('quickAdd.add')}
            </button>
          </div>
          <ColorSwatches name="the new category" value={newColor} onChange={setNewColor} />
        </form>
      </Modal>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => {
          if (!o) setPending(null);
        }}
        title={t('task.deleteTitle', { name: pending?.name ?? '' })}
        description={
          pendingCount === 0
            ? t('cat.unused')
            : t('cat.becomeUncategorized', { count: pendingCount })
        }
        confirmLabel={t('cat.deleteConfirm')}
        onConfirm={() => {
          if (pending) {
            deleteCategory(pending.id);
            undoToast(t('cat.deleted', { name: pending.name }));
          }
        }}
      />
    </>
  );
}
