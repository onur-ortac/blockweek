// LIST-13: quick add row, title + Enter, with a category picker.
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { sortByOrder } from '../../domain/order';
import { useDataStore } from '../../store/dataStore';
import { btnPrimary, input } from '../ui/styles';

export const QUICK_ADD_ID = 'quick-add-input';

export function QuickAdd() {
  const categories = useDataStore((s) => s.categories);
  const addTask = useDataStore((s) => s.addTask);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');

  const known = categories.some((c) => c.id === categoryId) ? categoryId : '';

  const submit = () => {
    const text = title.trim();
    if (text === '') return;
    addTask({ title: text, categoryId: known || null });
    setTitle('');
  };

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <input
        id={QUICK_ADD_ID}
        aria-label="New task title"
        placeholder="Add a task…  (N)"
        className={`${input} min-w-0 flex-1`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') (e.target as HTMLInputElement).blur();
        }}
      />
      <select
        aria-label="Category for the new task"
        className={`${input} w-32! shrink-0`}
        value={known}
        onChange={(e) => setCategoryId(e.target.value)}
      >
        <option value="">Uncategorized</option>
        {sortByOrder(categories).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <button type="submit" className={btnPrimary} disabled={title.trim() === ''}>
        <Plus className="size-4" aria-hidden />
        Add
      </button>
    </form>
  );
}
