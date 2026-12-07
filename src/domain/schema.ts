// Section 2.2 / 2.3: data and UI store schemas (TECH-09, DATA-15).
import { z } from 'zod';
import { config } from '../config';
import { isValidISODate } from './dates';

export const CURRENT_SCHEMA_VERSION = 1;

export const isoDateSchema = z.string().refine(isValidISODate, 'Expected YYYY-MM-DD');
export const isoDateTimeSchema = z.iso.datetime({ offset: true });

export const categoryColorSchema = z.enum([
  'sky',
  'cyan',
  'teal',
  'lime',
  'orange',
  'pink',
  'fuchsia',
  'stone',
]);
export const prioritySchema = z.enum(['low', 'medium', 'high', 'very-high']);

export const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  color: categoryColorSchema,
  order: z.string().min(1),
  isSample: z.boolean(),
});

export const taskSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  categoryId: z.string().nullable(),
  priority: prioritySchema.nullable(),
  dueDate: isoDateSchema.nullable(),
  estimatedMinutes: z.number().int().positive().nullable(),
  notes: z.string(),
  tags: z.array(z.string()),
  order: z.string().min(1),
  createdAt: isoDateTimeSchema,
  completedAt: isoDateTimeSchema.nullable(),
  deferredAt: isoDateTimeSchema.nullable(),
  deferredUntil: isoDateSchema.nullable(),
  archivedAt: isoDateTimeSchema.nullable(),
  isSample: z.boolean(),
});

// DATA-08: 15–1440 minutes, multiple of 15.
export const durationSchema = z
  .number()
  .int()
  .min(config.minBlockMinutes)
  .max(1440)
  .refine((n) => n % config.snapMinutes === 0, 'Duration must be a multiple of 15');

export const scheduleEntrySchema = z.object({
  id: z.string().min(1),
  taskId: z.string().min(1),
  date: isoDateSchema,
  startMinute: z.number().int().min(0).max(1439).nullable(),
  duration: durationSchema,
  completedAt: isoDateTimeSchema.nullable(),
  startedAt: isoDateTimeSchema.nullable(),
  actualMinutes: z.number().int().min(0).nullable(),
  createdAt: isoDateTimeSchema,
  seriesId: z.null(), // WEEK-01: reserved for v2
});

export const dataStateSchema = z
  .object({
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    categories: z.array(categorySchema),
    tasks: z.array(taskSchema),
    scheduleEntries: z.array(scheduleEntrySchema),
  })
  .superRefine((state, ctx) => {
    const unique = (ids: string[], what: string) => {
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({ code: 'custom', message: `Duplicate ${what} id` });
      }
    };
    unique(
      state.categories.map((c) => c.id),
      'category',
    );
    unique(
      state.tasks.map((t) => t.id),
      'task',
    );
    unique(
      state.scheduleEntries.map((e) => e.id),
      'entry',
    );
    const categoryIds = new Set(state.categories.map((c) => c.id));
    const taskIds = new Set(state.tasks.map((t) => t.id));
    for (const t of state.tasks) {
      if (t.categoryId !== null && !categoryIds.has(t.categoryId)) {
        ctx.addIssue({ code: 'custom', message: `Task ${t.id} references a missing category` });
      }
    }
    for (const e of state.scheduleEntries) {
      if (!taskIds.has(e.taskId)) {
        ctx.addIssue({ code: 'custom', message: `Entry ${e.id} references a missing task` });
      }
    }
  });

export type CategoryColor = z.infer<typeof categoryColorSchema>;
export type Priority = z.infer<typeof prioritySchema>;
export type Category = z.infer<typeof categorySchema>;
export type Task = z.infer<typeof taskSchema>;
export type ScheduleEntry = z.infer<typeof scheduleEntrySchema>;
export type DataState = z.infer<typeof dataStateSchema>;
/** The undoable, exportable part of the data store (UNDO-01). */
export type DataContent = Pick<DataState, 'categories' | 'tasks' | 'scheduleEntries'>;

export const emptyDataState = (): DataState => ({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  categories: [],
  tasks: [],
  scheduleEntries: [],
});

// ---- UI store (DATA-12) ----

export const statusSchema = z.enum([
  'backlog',
  'planned',
  'in-progress',
  'done',
  'overdue',
  'deferred',
]);

export const listViewSchema = z.enum(['flat', 'grouped']);
export const sortBySchema = z.enum(['manual', 'priority', 'dueDate', 'created']);

export const filtersSchema = z.object({
  /** `null` stands for Uncategorized. */
  categoryIds: z.array(z.string().nullable()),
  statuses: z.array(statusSchema),
  priorities: z.array(prioritySchema),
  tags: z.array(z.string()),
  hideDeferred: z.boolean(),
});

export const uiStateSchema = z.object({
  gridVisible: z.boolean(),
  listView: listViewSchema,
  sortBy: sortBySchema,
  filters: filtersSchema,
  /** Category ids of collapsed groups; `null` stands for Uncategorized. */
  collapsedGroups: z.array(z.string().nullable()),
  collapsedTaskIds: z.array(z.string()),
  completedSectionOpen: z.boolean(),
  lastExportAt: isoDateTimeSchema.nullable(),
  backupReminderSnoozedUntil: isoDateTimeSchema.nullable(),
  firstRunAt: isoDateTimeSchema.nullable(),
  sampleBannerDismissed: z.boolean(),
  /** LAYOUT-07. Defaults keep UI states stored before this field valid (DATA-15). */
  listPanelOpen: z.boolean().default(true),
  /** CAL-17 */
  blockDetails: z.boolean().default(false),
});

export type Status = z.infer<typeof statusSchema>;
export type ListView = z.infer<typeof listViewSchema>;
export type SortBy = z.infer<typeof sortBySchema>;
export type Filters = z.infer<typeof filtersSchema>;
export type UiState = z.infer<typeof uiStateSchema>;

export const emptyFilters = (): Filters => ({
  categoryIds: [],
  statuses: [],
  priorities: [],
  tags: [],
  hideDeferred: false,
});

export const defaultUiState = (): UiState => ({
  gridVisible: true,
  listView: 'flat',
  sortBy: 'manual',
  filters: emptyFilters(),
  collapsedGroups: [],
  collapsedTaskIds: [],
  completedSectionOpen: false,
  lastExportAt: null,
  backupReminderSnoozedUntil: null,
  firstRunAt: null,
  sampleBannerDismissed: false,
  listPanelOpen: true,
  blockDetails: false,
});
