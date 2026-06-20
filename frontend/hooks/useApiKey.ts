"use client";

import { useCallback, useSyncExternalStore } from "react";

const API_KEY_STORAGE = "jobfit_anthropic_api_key";
const API_KEY_VALIDATED_STORAGE = "jobfit_api_key_validated";

const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function readApiKey() {
  return sessionStorage.getItem(API_KEY_STORAGE) ?? "";
}

function readIsValidated() {
  const key = sessionStorage.getItem(API_KEY_STORAGE) ?? "";
  return (
    sessionStorage.getItem(API_KEY_VALIDATED_STORAGE) === "true" && key.length > 0
  );
}

export function useApiKey() {
  const apiKey = useSyncExternalStore(subscribe, readApiKey, () => "");
  const isValidated = useSyncExternalStore(
    subscribe,
    readIsValidated,
    () => false,
  );
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const setApiKey = useCallback((key: string) => {
    sessionStorage.setItem(API_KEY_STORAGE, key);
    sessionStorage.removeItem(API_KEY_VALIDATED_STORAGE);
    emitChange();
  }, []);

  const markValidated = useCallback(() => {
    sessionStorage.setItem(API_KEY_VALIDATED_STORAGE, "true");
    emitChange();
  }, []);

  const clearValidation = useCallback(() => {
    sessionStorage.removeItem(API_KEY_VALIDATED_STORAGE);
    emitChange();
  }, []);

  return {
    apiKey,
    setApiKey,
    isValidated,
    markValidated,
    clearValidation,
    hydrated,
  };
}
