import { useSyncExternalStore } from "react";
import { validateCatalog } from "../../core/catalog";
import { createKernel, type CoreKernel } from "../../core/kernel";
import { loadCoreProfile, resetCoreProfile, saveCoreProfile } from "../../core/save";
import type { CoreProfileState } from "../../core/state";
import { vanillaBaseCatalog } from "../../core/vanillaBase";

let kernel: CoreKernel | null = null;
let persistenceBound = false;

function bindPersistence(): void {
  if (persistenceBound) return;
  persistenceBound = true;
  const persist = (): void => {
    if (kernel !== null) saveCoreProfile(kernel.getState());
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persist();
  });
  window.addEventListener("pagehide", persist);
}

export function bootCoreKernel(): CoreKernel {
  if (kernel !== null) return kernel;
  const errors = validateCatalog(vanillaBaseCatalog);
  if (errors.length > 0) console.error("[core] content catalog invalid:", errors);
  kernel = createKernel({ content: vanillaBaseCatalog, state: loadCoreProfile(Date.now() >>> 0) });
  bindPersistence();
  return kernel;
}

export function resetCoreKernel(): void {
  const instance = bootCoreKernel();
  resetCoreProfile();
  instance.dispatch({ type: "profile:reset", seed: Date.now() >>> 0 });
  saveCoreProfile(instance.getState());
}

export function useCoreKernel(): CoreProfileState {
  const instance = bootCoreKernel();
  return useSyncExternalStore(instance.subscribe, instance.getState);
}