"use client";

import { useSyncExternalStore } from "react";

export type ToastType = "success" | "error" | "warning";

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

// Store simples em nível de módulo: qualquer componente (página, formulário,
// etc.) pode disparar um toast sem prop drilling. O container se inscreve via
// useSyncExternalStore.
let toasts: Toast[] = [];
const listeners = new Set<() => void>();
let nextId = 1;

// Sucesso/aviso somem sozinhos; erro exige fechamento manual.
const AUTO_DISMISS_MS = 4000;

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return toasts;
}

export function removeToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function addToast(type: ToastType, message: string): number {
  const id = nextId++;
  toasts = [...toasts, { id, type, message }];
  emit();

  if (type !== "error") {
    setTimeout(() => removeToast(id), AUTO_DISMISS_MS);
  }
  return id;
}

export const toast = {
  success: (message: string) => addToast("success", message),
  error: (message: string) => addToast("error", message),
  warning: (message: string) => addToast("warning", message),
};

/** Hook consumido pelo container <Toast /> para renderizar a fila atual. */
export function useToasts() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { toasts: items, removeToast };
}
