import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface UseRealtimeQueueProps {
  clinicId: string;
  onChange: () => void;
}

export function useRealtimeQueue({
  clinicId,
  onChange,
}: UseRealtimeQueueProps) {
  useEffect(() => {

    supabase.auth.getUser().then(({ data }) => {
      console.log(
        "[REALTIME USER]",
        data.user?.id
      );
    });
    const channel = supabase
      .channel(`queue-${clinicId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "queue_items",
        },
        (payload) => {
          console.log(
            "[QUEUE REALTIME EVENT]",
            payload.eventType,
            payload
          );

          onChange();
        }
      )
      .subscribe((status) => {
        console.log(
          "[QUEUE SUBSCRIPTION]",
          status
        );
      });

    return () => {
      console.log(
        "[QUEUE SUBSCRIPTION REMOVED]"
      );

      supabase.removeChannel(channel);
    };
  }, [clinicId, onChange]);
}