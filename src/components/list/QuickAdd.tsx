// LIST-13: quick add row, title + Enter, with a category picker.
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useDataStore } from '../../store/dataStore';
import { btnPrimary, input } from '../ui/styles';
import { CategoryButton } from './FieldEditors';

export const QUICK_ADD_ID = 'quick-add-input';

export function QuickAdd() {
  const categories = useDataStore((s) => s.categories);
  const addTask = useDataStore((s) => s.addTask);
  const addCategory = useDataStore((s) => s.addCategory);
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
      <CategoryButton
        label="Category for the new task"
        className="w-40! shrink-0"
        value={known || null}
        onChange={(id) => setCategoryId(id ?? '')}
        onCreate={(name, color) => addCategory({ name, color })}
      />
      <button type="submit" className={btnPrimary} disabled={title.trim() === ''}>
        <Plus className="size-4" aria-hidden />
        Add
      </button>
    </form>
  );
}
