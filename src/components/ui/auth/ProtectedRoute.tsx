import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { getActiveSession } from "@/lib/calcuhealth-store";

interface Props {
  children: ReactNode;
}

export function ProtectedRoute({ children }: Props) {
  const [status, setStatus] = useState<"loading" | "authed" | "guest">("loading");

  useEffect(() => {
    getActiveSession()
      .then((session) => setStatus(session ? "authed" : "guest"))
      .catch(() => setStatus("guest"));
  }, []);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading workspace...
      </div>
    );
  }

  if (status === "guest") {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
