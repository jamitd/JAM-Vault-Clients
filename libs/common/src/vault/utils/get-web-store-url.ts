import { DeviceType } from "../../enums";

/**
 * Returns the page to install the JAM Vault browser extension from, or `null` when the browser's
 * store does not list it yet. Callers show "coming soon" for `null`.
 *
 * JAM Vault has no store listings yet. Add a case for each `DeviceType` here as its listing goes
 * live.
 */
export const getWebStoreUrl = (_deviceType: DeviceType): string | null => null;
