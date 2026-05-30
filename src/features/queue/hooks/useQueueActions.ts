import {  queueService } from "../services/queue.service"

export function useQueueActions() {

  return {

    enqueue:
      queueService.enqueue,

    advanceQueue:
      queueService.advanceQueue,

    completeConsultation:
      queueService.completeConsultation,

    cancelQueue:
      queueService.cancelQueue,
  }
}