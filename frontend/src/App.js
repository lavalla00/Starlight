import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { GenderFilterProvider } from "@/contexts/GenderFilterContext";
import { Toaster } from "sonner";

import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";
import Login from "@/pages/Login";
import AuthCallback from "@/pages/AuthCallback";
import Landing from "@/pages/Landing";
import Directory from "@/pages/Directory";
import CelebrityProfile from "@/pages/CelebrityProfile";
import UserProfile from "@/pages/UserProfile";
import AdminPanel from "@/pages/AdminPanel";
import Compare from "@/pages/Compare";
import Genres from "@/pages/Genres";
import GenreDetail from "@/pages/GenreDetail";

function AppRouter() {
  const location = useLocation();
  // Detect session_id in URL fragment SYNCHRONOUSLY during render to avoid race conditions
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <Landing />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/celebrities"
        element={
          <ProtectedRoute>
            <Layout>
              <Directory />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/celebrities/:id"
        element={
          <ProtectedRoute>
            <Layout>
              <CelebrityProfile />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/compare"
        element={
          <ProtectedRoute>
            <Layout>
              <Compare />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/genres"
        element={
          <ProtectedRoute>
            <Layout>
              <Genres />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/genres/:slug"
        element={
          <ProtectedRoute>
            <Layout>
              <GenreDetail />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Layout>
              <UserProfile />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute adminOnly>
            <Layout>
              <AdminPanel />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <GenderFilterProvider>
            <AppRouter />
            <Toaster theme="dark" position="bottom-right" toastOptions={{
              style: {
                background: "#141417",
                border: "1px solid #27272A",
                color: "#F5F5DC",
                fontFamily: "Outfit, sans-serif",
              }
            }} />
          </GenderFilterProvider>
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
