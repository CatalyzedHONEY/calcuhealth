import type { QueueStatus } from "../types/queue.types"

export const VALID_TRANSITIONS: Record<
    QueueStatus,
    QueueStatus[]
> = {
    waiting: [
        "called",
        "cancelled",
        "no_show"
    ],

    called: [
        "checked_in",
        "cancelled",
        "no_show"
    ],

    checked_in: [
        "consulting"
    ],

    consulting: [
        "completed"
    ],

    completed: [],

    cancelled: [],

    no_show: [],
}

export function canTransition(
    from: QueueStatus,
    to: QueueStatus
) {
    return VALID_TRANSITIONS[from]
        .includes(to)
}