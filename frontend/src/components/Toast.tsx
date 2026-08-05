"use client";

import clsx from "clsx";

import { useToasts, type ToastType } from "@/lib/useToast";

const STYLES: Record<ToastType, string> = {
  success: "border-green-200 bg-green-50 text-green-800",
  error: "border-red-200 bg-red-50 text-red-800",
  warning: "border-yellow-200 bg-yellow-50 text-yellow-800",
};

const ICONS: Record<ToastType, string> = {
  success: "✓",
  error: "!",
  warning: "⚠",
};

export default function Toast() {
  const { toasts, removeToast } = useToasts();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      role="region"
      aria-label="Notificações"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="alert"
          className={clsx(
            "flex items-start gap-3 rounded-lg border p-3 text-sm shadow-md",
            STYLES[t.type],
          )}
        >
          <span aria-hidden className="mt-0.5 font-bold">
            {ICONS[t.type]}
          </span>
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => removeToast(t.id)}
            aria-label="Fechar notificação"
            className="shrink-0 text-lg leading-none opacity-60 hover:opacity-100"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
