/** Payments made from this browser (local only; the source of truth is Stellar + the Sunny API). */
export type Activity = { id: string; amount: number; currency: string; country: string; usdc: number; tx: string; status: string; at: number };
const K = "sunny.activity";
export const activity = (): Activity[] => { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch { return []; } };
export function record(a: Activity) {
  localStorage.setItem(K, JSON.stringify([a, ...activity().filter((x) => x.id !== a.id)].slice(0, 30)));
  window.dispatchEvent(new Event("sunny:activity"));
}
export const FLAG: Record<string, string> = { BR: "🇧🇷", VN: "🇻🇳", PH: "🇵🇭", AR: "🇦🇷", PE: "🇵🇪", CO: "🇨🇴", TH: "🇹🇭", ID: "🇮🇩", BO: "🇧🇴", MX: "🇲🇽" };
