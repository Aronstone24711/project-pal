import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, HashRouter, Routes, Route } from "react-router-dom";

// The single-file copy opens from disk, where only hash links (#/community) work.
const Router = import.meta.env.VITE_STANDALONE ? HashRouter : BrowserRouter;
import { ThemeProvider } from "@/contexts/ThemeContext";
import Index from "./pages/Index";
const PcbLab = lazy(() => import("./pages/PcbLab"));
const Auth = lazy(() => import("./pages/Auth"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Community = lazy(() => import("./pages/Community"));
const CommunityPost = lazy(() => import("./pages/CommunityPost"));
const WritePost = lazy(() => import("./pages/WritePost"));
const MyProfile = lazy(() => import("./pages/MyProfile"));
const Feedback = lazy(() => import("./pages/Feedback"));
const FeedbackInbox = lazy(() => import("./pages/FeedbackInbox"));
import { useContentProtection } from "@/hooks/useContentProtection";

const queryClient = new QueryClient();

const App = () => {
  useContentProtection();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Router>
            <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/pcb-lab" element={<PcbLab />} />
              <Route path="/auth" element={<Auth mode="login" />} />
              <Route path="/signup" element={<Auth mode="signup" />} />
              <Route path="/community" element={<Community />} />
              <Route path="/community/:id" element={<CommunityPost />} />
              <Route path="/write" element={<WritePost />} />
              <Route path="/write/:id" element={<WritePost />} />
              <Route path="/me" element={<MyProfile />} />
              <Route path="/feedback" element={<Feedback />} />
              <Route path="/feedback/inbox" element={<FeedbackInbox />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </Router>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
