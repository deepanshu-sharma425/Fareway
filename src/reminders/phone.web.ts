import type { Day } from '@/lib/dates';

/** A browser can not send a message weeks later, when the page is closed. */
export const canRemind = false;

export const loadReminders = async (): Promise<Record<string, Day>> => ({});
export const dropReminder = async () => {};
export const dropAllReminders = async () => {};
export const keepReminders = async () => {};
export const setReminder = async (): Promise<'set' | 'late' | 'denied'> => 'denied';
export const useOpenedReminder = () => {};
