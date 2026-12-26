// What the cases of the "complete an appointment" feature expect to see (SCR-04 list, SCR-06 dialog).
export const COMPLETE_TEXTS = {
  DIALOG_TITLE: "Complete appointment",
  DIALOG_SUBTITLE: "Record that the visit took place.",
  NOTE_PLACEHOLDER: "e.g. Reviewed BP, follow-up in 4 weeks",
  SUBMIT_LABEL: "Mark completed",
  STATUS_SCHEDULED: "Scheduled",
  STATUS_COMPLETED: "Completed",
  TOAST_COMPLETED: "Appointment completed",
  EVENT_COMPLETED: "COMPLETED",
} as const;

/** The actions of a row's menu (the keys the actions menu knows). */
export const ROW_ACTIONS = {
  RESCHEDULE: "reschedule",
  CANCEL: "cancel",
  COMPLETE: "complete",
  HISTORY: "history",
} as const;
