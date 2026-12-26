import { DeviceType } from "../../enums";

/**
 * Returns the page to install the JAM Vault browser extension from.
 *
 * JAM Vault has no store listings yet, so every browser gets the download page. Add a case for each
 * `DeviceType` here as its listing goes live.
 */
export const getWebStoreUrl = (_deviceType: DeviceType): string =>
  "https://jamitd.co.uk/download/#downloads-web-browser";
