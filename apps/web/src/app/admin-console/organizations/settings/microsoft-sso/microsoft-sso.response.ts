import { BaseResponse } from "@bitwarden/common/models/response/base.response";

export class MicrosoftSsoResponse extends BaseResponse {
  /** False when the server has no app registration with Microsoft, so nothing can be turned on. */
  readonly available: boolean;
  readonly enabled: boolean;
  readonly tenantId: string | null;
  /** What members type when their email address does not lead to the organization. */
  readonly identifier: string | null;
  /** JAM Vault's application ID at Microsoft. */
  readonly clientId: string | null;
  /** Where Microsoft sends the administrator after approving JAM Vault. */
  readonly approvedUrl: string | null;

  constructor(response: unknown) {
    super(response);
    this.available = this.getResponseProperty("Available") ?? false;
    this.enabled = this.getResponseProperty("Enabled") ?? false;
    this.tenantId = this.getResponseProperty("TenantId") ?? null;
    this.identifier = this.getResponseProperty("Identifier") ?? null;
    this.clientId = this.getResponseProperty("ClientId") ?? null;
    this.approvedUrl = this.getResponseProperty("ApprovedUrl") ?? null;
  }
}
