import { MemberDecryptionType as SdkMemberDecryptionType } from "@bitwarden/sdk-internal";

// Re-export the SdkMemberDecryptionType so we have a single source of truth
export {
  /** @deprecated Import directly from @bitwarden/sdk-internal instead. **/
  SdkMemberDecryptionType as MemberDecryptionType,
};
