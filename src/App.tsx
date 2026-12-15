import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ProtectedRoute } from "@/components/ui/auth/ProtectedRoute";
import LandingDirectoryPage from "@/pages/LandingDirectoryPage";

const Dashboard = lazy(() => import("@/pages/Dashboard"));
const LoginPage = lazy(() => import("@/pages/Login"));
const PublicClinicPage = lazy(() => import("@/pages/PublicClinicPage"));
const PublicQueuePage = lazy(() => import("@/pages/PublicQueuePage"));
const SignupPage = lazy(() => import("@/pages/SignupPage"));

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background font-telemetry text-xs uppercase tracking-[0.2em] text-muted-foreground">
      Loading CalcuHEALTH...
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingDirectoryPage />} />
            <Route path="/c/:slug" element={<PublicClinicPage />} />
            <Route path="/queue/:slug" element={<PublicQueuePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
