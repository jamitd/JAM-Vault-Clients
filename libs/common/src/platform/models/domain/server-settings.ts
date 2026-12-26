export class ServerSettings {
  disableUserRegistration: boolean;
  suppressOnboardingInterstitials: boolean;
  disableEmailVerification: boolean;
  disableOpenInviteLinkEmailVerification: boolean;
  /** Whether this server can sign people in with Microsoft. False on servers that do not say. */
  enableMicrosoftSso: boolean;

  constructor(data?: Partial<ServerSettings>) {
    this.disableUserRegistration = data?.disableUserRegistration ?? false;
    this.suppressOnboardingInterstitials = data?.suppressOnboardingInterstitials ?? false;
    this.disableEmailVerification = data?.disableEmailVerification ?? false;
    this.disableOpenInviteLinkEmailVerification =
      data?.disableOpenInviteLinkEmailVerification ?? false;
    this.enableMicrosoftSso = data?.enableMicrosoftSso ?? false;
  }
}
