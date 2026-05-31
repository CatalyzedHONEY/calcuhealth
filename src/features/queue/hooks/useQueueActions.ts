import { queueService } from "../services/queue.service.ts"

export function useQueueActions() {

  return {
    enqueue:
      queueService.enqueue,
  
    advanceQueue:
      queueService.advanceQueue,
  
    checkInPatient:
      queueService.checkInPatient,
  
    startConsultation:
      queueService.startConsultation,
  
    completeConsultation:
      queueService.completeConsultation,
  
    markNoShow:
      queueService.markNoShow,
  
    cancelQueue:
      queueService.cancelQueue,
  }
}