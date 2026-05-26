export const TRANSITIONS = {
  scheduled: [
    "checked_in",
    "cancelled",
    "no_show"
  ],

  checked_in: [
    "in_consultation"
  ],

  in_consultation: [
    "completed"
  ],

  completed: [],

  cancelled: [],

  no_show: []
}