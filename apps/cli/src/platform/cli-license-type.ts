/**
 * The license the running CLI build was produced under. The values match the `bw-{license}-*`
 * prefix of the CLI release assets.
 */
export const CliLicenseType = Object.freeze({
  /** Built from `apps/cli` (GPL). */
  Oss: "oss",
  /** The upstream commercial build. JAM Vault does not ship one. */
  Bit: "bit",
} as const);
export type CliLicenseType = (typeof CliLicenseType)[keyof typeof CliLicenseType];
