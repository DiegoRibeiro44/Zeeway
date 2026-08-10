"use client";

import { useEffect, useState } from "react";

import DemandForm from "@/components/DemandForm";
import type { Demand, DemandCreate } from "@/lib/types";

interface DemandDialogProps {
  isOpen: boolean;
  initialData?: Demand;
  onClose: () => void;
  onSubmit: (data: DemandCreate) => Promise<void>;
}

export default function DemandDialog({
  isOpen,
  initialData,
  onClose,
  onSubmit,
}: DemandDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fecha ao pressionar Escape e trava o scroll do body enquanto aberto.
  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmitting) onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const title = initialData ? "Editar demanda" : "Nova demanda";

  /**
   * Encaminha a submissão. Em caso de sucesso, fecha o modal.
   * Em caso de erro, re-lança para que o DemandForm exiba a mensagem e
   * permita nova tentativa (retry) sem perder os dados digitados.
   */
  async function handleSubmit(data: DemandCreate) {
    setIsSubmitting(true);
    try {
      await onSubmit(data);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demand-dialog-title"
    >
      {/* Overlay escuro — clicar fora fecha (exceto durante submissão). */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden
      />

      {/* Painel: full width no mobile, max-w-md no desktop. */}
      <div className="relative z-10 w-full max-h-[90vh] overflow-y-auto rounded-t-lg bg-white p-6 shadow-xl sm:max-w-md sm:rounded-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="demand-dialog-title"
            className="text-lg font-semibold text-gray-900"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fechar"
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        <DemandForm
          initialData={initialData}
          onSubmit={handleSubmit}
          onCancel={onClose}
          isLoading={isSubmitting}
        />
      </div>
    </div>
  );
}
