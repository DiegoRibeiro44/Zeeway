"use client";

import { useMemo, useState } from "react";
import { z } from "zod";

import {
  IMPACT_LEVELS,
  URGENCY_LEVELS,
  type Demand,
  type DemandCreate,
} from "@/lib/types";

interface DemandFormProps {
  initialData?: Demand;
  onSubmit: (data: DemandCreate) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
}

const formSchema = z.object({
  titulo: z
    .string()
    .min(3, "Título deve ter no mínimo 3 caracteres")
    .max(255, "Título deve ter no máximo 255 caracteres"),
  descricao: z.string().max(1000, "Descrição deve ter no máximo 1000 caracteres"),
  solicitante: z
    .string()
    .min(3, "Solicitante deve ter no mínimo 3 caracteres")
    .max(255, "Solicitante deve ter no máximo 255 caracteres"),
  impacto: z
    .number()
    .int()
    .min(1, "Impacto deve estar entre 1 e 5")
    .max(5, "Impacto deve estar entre 1 e 5"),
  urgencia: z
    .number()
    .int()
    .min(1, "Urgência deve estar entre 1 e 5")
    .max(5, "Urgência deve estar entre 1 e 5"),
});

type FormValues = z.infer<typeof formSchema>;
type FieldErrors = Partial<Record<keyof FormValues, string>>;

function initialValues(initialData?: Demand): FormValues {
  return {
    titulo: initialData?.titulo ?? "",
    descricao: initialData?.descricao ?? "",
    solicitante: initialData?.solicitante ?? "",
    impacto: initialData?.impacto ?? 3,
    urgencia: initialData?.urgencia ?? 3,
  };
}

export default function DemandForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
}: DemandFormProps) {
  const [values, setValues] = useState<FormValues>(() =>
    initialValues(initialData),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>(
    {},
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Prioridade calculada no cliente apenas como pré-visualização; o valor
  // oficial vem do servidor após o submit.
  const prioridadePreview = useMemo(
    () => values.impacto * 2 + values.urgencia,
    [values.impacto, values.urgencia],
  );

  function validate(next: FormValues): FieldErrors {
    const result = formSchema.safeParse(next);
    if (result.success) return {};
    const fieldErrors: FieldErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof FormValues;
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return fieldErrors;
  }

  function updateField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    const next = { ...values, [key]: value };
    setValues(next);
    // Validação em tempo real: só exibimos erro de campo já "tocado".
    setErrors(validate(next));
  }

  function markTouched(key: keyof FormValues) {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }

  const isValid = Object.keys(validate(values)).length === 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const fieldErrors = validate(values);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      setTouched({
        titulo: true,
        descricao: true,
        solicitante: true,
        impacto: true,
        urgencia: true,
      });
      return;
    }

    const payload: DemandCreate = {
      ...values,
      titulo: values.titulo.trim(),
      solicitante: values.solicitante.trim(),
      status: initialData?.status ?? "Pendente",
    };

    try {
      await onSubmit(payload);
      // Em modo de criação, limpa o formulário após sucesso.
      if (!initialData) {
        setValues(initialValues());
        setErrors({});
        setTouched({});
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Erro ao salvar.");
    }
  }

  const showError = (key: keyof FormValues) =>
    touched[key] && errors[key] ? errors[key] : undefined;

  const inputClass =
    "w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-gray-100 disabled:text-gray-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {submitError}
        </div>
      )}

      <div>
        <label htmlFor="titulo" className="mb-1 block text-sm font-medium text-gray-700">
          Título <span className="text-red-500">*</span>
        </label>
        <input
          id="titulo"
          type="text"
          value={values.titulo}
          disabled={isLoading}
          onChange={(e) => updateField("titulo", e.target.value)}
          onBlur={() => markTouched("titulo")}
          aria-invalid={Boolean(showError("titulo"))}
          aria-describedby={showError("titulo") ? "titulo-error" : undefined}
          className={inputClass}
        />
        {showError("titulo") && (
          <p id="titulo-error" className="mt-1 text-xs text-red-600">
            {showError("titulo")}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="descricao"
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Descrição
        </label>
        <textarea
          id="descricao"
          rows={3}
          value={values.descricao}
          disabled={isLoading}
          onChange={(e) => updateField("descricao", e.target.value)}
          onBlur={() => markTouched("descricao")}
          aria-invalid={Boolean(showError("descricao"))}
          aria-describedby={showError("descricao") ? "descricao-error" : undefined}
          className={inputClass}
        />
        <div className="mt-1 flex justify-between text-xs">
          <span className="text-red-600">{showError("descricao") ?? ""}</span>
          <span className="text-gray-500">{values.descricao.length}/1000</span>
        </div>
      </div>

      <div>
        <label
          htmlFor="solicitante"
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Solicitante <span className="text-red-500">*</span>
        </label>
        <input
          id="solicitante"
          type="text"
          value={values.solicitante}
          disabled={isLoading}
          onChange={(e) => updateField("solicitante", e.target.value)}
          onBlur={() => markTouched("solicitante")}
          aria-invalid={Boolean(showError("solicitante"))}
          aria-describedby={
            showError("solicitante") ? "solicitante-error" : undefined
          }
          className={inputClass}
        />
        {showError("solicitante") && (
          <p id="solicitante-error" className="mt-1 text-xs text-red-600">
            {showError("solicitante")}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="impacto"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Impacto <span className="text-red-500">*</span>
          </label>
          <select
            id="impacto"
            value={values.impacto}
            disabled={isLoading}
            onChange={(e) => updateField("impacto", Number(e.target.value))}
            className={inputClass}
          >
            {IMPACT_LEVELS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="urgencia"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Urgência <span className="text-red-500">*</span>
          </label>
          <select
            id="urgencia"
            value={values.urgencia}
            disabled={isLoading}
            onChange={(e) => updateField("urgencia", Number(e.target.value))}
            className={inputClass}
          >
            {URGENCY_LEVELS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-sm text-gray-700">
        Prioridade estimada:{" "}
        <span className="font-semibold text-gray-900">{prioridadePreview}</span>{" "}
        <span className="text-xs text-gray-500">(confirmada pelo servidor)</span>
      </p>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isLoading || !isValid}
          className="rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? "Salvando..." : initialData ? "Salvar" : "Cadastrar demanda"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
