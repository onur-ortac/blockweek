// LIST-14: double-click the title to edit inline.
import { t } from '../../i18n/core';
import { useState } from 'react';
import type { Task } from '../../domain/schema';
import { useDataStore } from '../../store/dataStore';
import { focusRing, input } from '../ui/styles';

export function InlineTitle({
  task,
  className,
}: {
  task: Pick<Task, 'id' | 'title'>;
  className: string;
}) {
  const updateTask = useDataStore((s) => s.updateTask);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  const commit = () => {
    const title = draft.trim();
    if (title !== '' && title !== task.title) updateTask(task.id, { title });
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        autoFocus
        aria-label={t('task.titleField')}
        className={`${input} py-0.5`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            e.stopPropagation();
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <span
      className={`${className} ${focusRing} cursor-text rounded`}
      tabIndex={0}
      title={`${task.title}\n${t('task.editHint')}`}
      onDoubleClick={() => {
        setDraft(task.title);
        setEditing(true);
      }}
      onKeyDown={(e) => {
        if (e.key === 'F2') {
          setDraft(task.title);
          setEditing(true);
        }
      }}
    >
      {task.title}
    </span>
  );
}
