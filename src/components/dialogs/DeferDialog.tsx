// EVT-09: Defer… with an optional end date (STATUS-14).
import { dateInputLang, t } from '../../i18n/core';
import { useState } from 'react';
import { addDays, toISODate } from '../../domain/dates';
import type { Task } from '../../domain/schema';
import { useClockStore } from '../../store/clockStore';
import { useDataStore } from '../../store/dataStore';
import { btn, btnPrimary, input, label } from '../ui/styles';
import { Modal } from '../ui/Modal';

export function DeferDialog({
  task,
  onOpenChange,
}: {
  task: Pick<Task, 'id' | 'title'>;
  onOpenChange: (open: boolean) => void;
}) {
  const now = useClockStore((s) => s.now);
  const deferTask = useDataStore((s) => s.deferTask);
  const [until, setUntil] = useState('');
  const tomorrow = addDays(toISODate(now), 1);
  const invalid = until !== '' && until < tomorrow;

  return (
    <Modal
      open
      onOpenChange={onOpenChange}
      title={t('defer.title')}
      description={t('defer.description', { name: task.title })}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (invalid) return;
          deferTask(task.id, until === '' ? null : until);
          onOpenChange(false);
        }}
      >
        <div>
          <label className={label} htmlFor="defer-until">
            {t('defer.until')}
          </label>
          <input
            id="defer-until"
            type="date"
            lang={dateInputLang()}
            min={tomorrow}
            className={input}
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
          <p className="mt-1 text-xs text-fg-3">{t('defer.help')}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className={btn} onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </button>
          <button type="submit" className={btnPrimary} disabled={invalid}>
            {t('defer.confirm')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
