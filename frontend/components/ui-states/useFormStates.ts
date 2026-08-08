"use client";
// ============================================================
// useFormStates — Comprehensive form state management hook
// Manages: idle, typing, validating, submitting, success, failed, unsaved changes
// ============================================================

import { useState, useCallback, useRef, useEffect } from "react";

export type FormState = "idle" | "typing" | "validating" | "submitting" | "success" | "failed" | "readonly" | "disabled";

export interface UseFormStatesOptions {
  initialValues?: Record<string, unknown>;
  validate?: (values: Record<string, unknown>) => Record<string, string>;
  onSubmit?: (values: Record<string, unknown>) => Promise<unknown>;
  autoResetSuccessMs?: number;
}

export interface UseFormStatesReturn {
  formState: FormState;
  errors: Record<string, string>;
  values: Record<string, unknown>;
  isDirty: boolean;
  setValue: (field: string, value: unknown) => void;
  setValues: (values: Record<string, unknown>) => void;
  validate: () => boolean;
  submit: () => Promise<void>;
  reset: () => void;
  setReadonly: (readonly: boolean) => void;
  setDisabled: (disabled: boolean) => void;
  clearError: (field: string) => void;
}

export function useFormStates({
  initialValues = {},
  validate,
  onSubmit,
  autoResetSuccessMs = 3000,
}: UseFormStatesOptions = {}): UseFormStatesReturn {
  const [formState, setFormState] = useState<FormState>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [values, setValuesState] = useState<Record<string, unknown>>(initialValues);
  const [isDirty, setIsDirty] = useState(false);
  const savedInitial = useRef<Record<string, unknown>>(initialValues);

  useEffect(() => {
    const dirty = JSON.stringify(values) !== JSON.stringify(savedInitial.current);
    setIsDirty(dirty);
  }, [values]);

  useEffect(() => {
    if (formState !== "success" || !autoResetSuccessMs) return;
    const t = setTimeout(() => setFormState("idle"), autoResetSuccessMs);
    return () => clearTimeout(t);
  }, [formState, autoResetSuccessMs]);

  const setValue = useCallback((field: string, value: unknown) => {
    setValuesState((prev) => ({ ...prev, [field]: value }));
    if (formState === "idle" || formState === "typing") setFormState("typing");
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, [formState]);

  const setValuesFn = useCallback((newValues: Record<string, unknown>) => {
    setValuesState(newValues);
    savedInitial.current = { ...newValues };
    setIsDirty(false);
    setErrors({});
    if (formState !== "readonly" && formState !== "disabled") setFormState("idle");
  }, [formState]);

  const validateFn = useCallback((): boolean => {
    if (!validate) return true;
    setFormState("validating");
    const errs = validate(values);
    setErrors(errs);
    const valid = Object.keys(errs).length === 0;
    if (!valid) setFormState("failed");
    else setFormState("idle");
    return valid;
  }, [values, validate]);

  const submit = useCallback(async () => {
    if (!validateFn()) return;
    setFormState("submitting");
    try {
      await onSubmit?.(values);
      setFormState("success");
      setErrors({});
      savedInitial.current = { ...values };
      setIsDirty(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Submission failed";
      setErrors({ _form: message });
      setFormState("failed");
    }
  }, [values, validateFn, onSubmit]);

  const reset = useCallback(() => {
    setValuesState(savedInitial.current);
    setErrors({});
    setIsDirty(false);
    setFormState("idle");
  }, []);

  const setReadonly = useCallback((readonly: boolean) => {
    setFormState(readonly ? "readonly" : "idle");
  }, []);

  const setDisabled = useCallback((disabled: boolean) => {
    setFormState(disabled ? "disabled" : "idle");
  }, []);

  const clearError = useCallback((field: string) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  return {
    formState, errors, values, isDirty,
    setValue, setValues: setValuesFn, validate: validateFn, submit, reset,
    setReadonly, setDisabled, clearError,
  };
}
