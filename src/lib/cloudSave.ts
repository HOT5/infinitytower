// Coal-era sandbox branch: cloud save is intentionally OFF (owner decision —
// experimental branch with a fresh SAVE_KEY). Both fetchCloudSave and
// pushCloudSave early-return on a falsy BASE, so this one line disables every
// cloud entry point. Re-enable by restoring the env wiring below if ever needed.
// const BASE = import.meta.env.VITE_CLOUD_SAVE_URL as string | undefined;
const BASE: string | undefined = undefined;

export interface CloudSaveResult {
  blob: string;
  savedAt: number;
}

export async function fetchCloudSave(telegramId: number): Promise<CloudSaveResult | null> {
  if (!BASE) return null;
  try {
    const res = await fetch(`${BASE}/save/${telegramId}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json() as CloudSaveResult;
  } catch (err) {
    console.warn("[cloud] fetch failed:", err);
    return null;
  }
}

export async function pushCloudSave(telegramId: number, blob: string, savedAt: number): Promise<boolean> {
  if (!BASE) return false;
  try {
    const res = await fetch(`${BASE}/save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ telegram_id: telegramId, blob, saved_at: savedAt }),
    });
    return res.ok;
  } catch (err) {
    console.warn("[cloud] push failed:", err);
    return false;
  }
}
