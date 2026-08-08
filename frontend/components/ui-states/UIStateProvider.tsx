"use client";
// ============================================================
// PCM UI State Context — Centralized state management for all UI states
// Manages loading, error, offline, network, auth, and toast states
// ============================================================

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import type { UIState, UIStateType } from "./types";
import ConfirmationDialog from "./ConfirmationDialog";

interface UIStateContextValue {
  // Global UI state
  state: UIState;
  setState: (state: UIState) => void;

  // Loading
  setLoading: (loading: boolean, message?: string) => void;
  isLoading: boolean;

  // Error
  setError: (error: Error | string, code?: number, id?: string) => void;
  clearError: () => void;
  hasError: boolean;

  // Offline
  isOffline: boolean;
  setOffline: (offline: boolean) => void;

  // Slow network
  isSlowNetwork: boolean;
  setSlowNetwork: (slow: boolean) => void;
  networkLatency: number;

  // Maintenance
  isMaintenance: boolean;
  setMaintenance: (maintenance: boolean) => void;

  // Toasts
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, "id">) => string;
  removeToast: (id: string) => void;
  clearToasts: () => void;

  // Confirmation dialogs
  confirmDialog: ConfirmDialogState | null;
  showConfirm: (options: Omit<ConfirmDialogState, "id">) => Promise<boolean>;
  confirmAction: () => void;
  hideConfirm: () => void;

  // Progress overlay
  progress: ProgressState | null;
  showProgress: (options: Omit<ProgressState, "id">) => string;
  updateProgress: (id: string, updates: Partial<ProgressState>) => void;
  hideProgress: (id: string) => void;

  // Session
  sessionExpired: boolean;
  setSessionExpired: (expired: boolean) => void;
}

export interface ToastItem {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message?: string;
  undoAction?: () => void;
  autoDismissMs?: number;
  duration?: number;
}

export interface ConfirmDialogState {
  id: string;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "info";
  resolve?: (value: boolean) => void;
}

export interface ProgressState {
  id: string;
  title: string;
  message?: string;
  progress?: number;
  currentStep?: string;
  steps?: string[];
  estimatedRemaining?: string;
  onCancel?: () => void;
}

const UIStateContext = createContext<UIStateContextValue | null>(null);

let toastCounter = 0;
let progressCounter = 0;

export function UIStateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<UIState>({ type: "idle" });
  const [isOffline, setIsOffline] = useState(false);
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);
  const [networkLatency, setNetworkLatency] = useState(0);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [progressList, setProgressList] = useState<ProgressState[]>([]);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Network monitoring
  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      if (state.type === "offline") {
        setState({ type: "idle" });
      }
    };
    const handleOffline = () => {
      setIsOffline(true);
      setState({ type: "offline", message: "You are currently offline" });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    setIsOffline(!navigator.onLine);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [state.type]);

  // Slow network detection via latency monitoring
  useEffect(() => {
    if (isOffline) return;

    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
    const interval = setInterval(async () => {
      const start = Date.now();
      try {
        await fetch(`${apiBase}/health`, { method: "HEAD", cache: "no-store" });
        const latency = Date.now() - start;
        setNetworkLatency(latency);
        if (latency > 5000) {
          setIsSlowNetwork(true);
        } else if (latency < 2000) {
          setIsSlowNetwork(false);
        }
      } catch {
        // Network issues handled by offline listener
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [isOffline]);

  // Auto-dismiss toasts
  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];
    toasts.forEach((t) => {
      if (t.autoDismissMs === 0) return; // manual dismiss only
      const timeout = setTimeout(() => {
        removeToast(t.id);
      }, t.autoDismissMs || 5000);
      timers.push(timeout);
    });
    return () => timers.forEach(clearTimeout);
  }, [toasts]);

  const setLoading = useCallback((loading: boolean, message?: string) => {
    setState({ type: loading ? "loading" : "idle", message });
  }, []);

  const setError = useCallback((error: Error | string, code?: number, id?: string) => {
    const err = typeof error === "string" ? new Error(error) : error;
    setState({ type: "error", error: err, errorCode: code, errorId: id });
  }, []);

  const clearError = useCallback(() => {
    setState({ type: "idle" });
  }, []);

  const setOffline = useCallback((offline: boolean) => {
    setIsOffline(offline);
    if (offline) {
      setState({ type: "offline", message: "You are currently offline" });
    }
  }, []);

  const setSlowNetwork = useCallback((slow: boolean) => {
    setIsSlowNetwork(slow);
  }, []);

  const setMaintenance = useCallback((maintenance: boolean) => {
    setIsMaintenance(maintenance);
    if (maintenance) {
      setState({ type: "maintenance", message: "System is under maintenance" });
    }
  }, []);

  const addToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `toast-${++toastCounter}-${Date.now()}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    return id;
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearToasts = useCallback(() => setToasts([]), []);

  const showConfirm = useCallback((options: Omit<ConfirmDialogState, "id">) => {
    return new Promise<boolean>((resolve) => {
      const id = `confirm-${Date.now()}`;
      setConfirmDialog({ ...options, id, resolve });
    });
  }, []);

  const confirmAction = useCallback(() => {
    confirmDialog?.resolve?.(true);
    setConfirmDialog(null);
  }, [confirmDialog]);

  const hideConfirm = useCallback(() => {
    confirmDialog?.resolve?.(false);
    setConfirmDialog(null);
  }, [confirmDialog]);

  const showProgress = useCallback((options: Omit<ProgressState, "id">) => {
    const id = `progress-${++progressCounter}`;
    setProgressList((prev) => [...prev, { ...options, id }]);
    return id;
  }, []);

  const updateProgress = useCallback((id: string, updates: Partial<ProgressState>) => {
    setProgressList((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  }, []);

  const hideProgress = useCallback((id: string) => {
    setProgressList((prev) => prev.filter((p) => p.id !== id));
  }, []);

  return (
    <UIStateContext.Provider
      value={{
        state,
        setState,
        setLoading,
        isLoading: state.type === "loading",
        setError,
        clearError,
        hasError: state.type === "error",
        isOffline,
        setOffline,
        isSlowNetwork,
        setSlowNetwork,
        networkLatency,
        isMaintenance,
        setMaintenance,
        toasts,
        addToast,
        removeToast,
        clearToasts,
        confirmDialog,
        showConfirm,
        confirmAction,
        hideConfirm,
        progress: progressList[0] || null,
        showProgress,
        updateProgress,
        hideProgress,
        sessionExpired,
        setSessionExpired,
      }}
    >
      {children}
      {/* Auto-rendered confirmation dialog — consumers don't need to wire this */}
      <ConfirmationDialog
        open={!!confirmDialog}
        title={confirmDialog?.title || ""}
        description={confirmDialog?.description || ""}
        confirmLabel={confirmDialog?.confirmLabel}
        cancelLabel={confirmDialog?.cancelLabel}
        variant={confirmDialog?.variant}
        onConfirm={confirmAction}
        onCancel={hideConfirm}
      />
    </UIStateContext.Provider>
  );
}

// Safe no-op defaults for SSR / outside-provider usage
const UI_STATE_DEFAULTS: UIStateContextValue = {
  state: { type: "idle" },
  setState: () => {},
  setLoading: () => {},
  isLoading: false,
  setError: () => {},
  clearError: () => {},
  hasError: false,
  isOffline: false,
  setOffline: () => {},
  isSlowNetwork: false,
  setSlowNetwork: () => {},
  networkLatency: 0,
  isMaintenance: false,
  setMaintenance: () => {},
  toasts: [],
  addToast: () => "",
  removeToast: () => {},
  clearToasts: () => {},
  confirmDialog: null,
  showConfirm: async () => false,
  confirmAction: () => {},
  hideConfirm: () => {},
  progress: null,
  showProgress: () => "",
  updateProgress: () => {},
  hideProgress: () => {},
  sessionExpired: false,
  setSessionExpired: () => {},
};

export function useUIState(): UIStateContextValue {
  const context = useContext(UIStateContext);
  // Return safe defaults instead of throwing — enables SSR, SSG,
  // and usage in components that may render before the provider mounts.
  return context ?? UI_STATE_DEFAULTS;
}

// Convenience hooks
export function useLoading(initial = false) {
  const [loading, setLoading] = useState(initial);
  const [message, setMessage] = useState<string | undefined>();

  const startLoading = useCallback((msg?: string) => {
    setLoading(true);
    setMessage(msg);
  }, []);

  const stopLoading = useCallback(() => {
    setLoading(false);
    setMessage(undefined);
  }, []);

  return { loading, message, startLoading, stopLoading, setLoading };
}

export function useNetworkStatus() {
  const { isOffline, isSlowNetwork, networkLatency } = useUIState();
  return { isOffline, isSlowNetwork, networkLatency };
}
