import { inject, Injectable } from "@angular/core";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { BaseResponse } from "@bitwarden/common/models/response/base.response";

export class FamilyVaultClaimResponse extends BaseResponse {
  businessName: string;
  /** False when the family vault is half price. */
  isFree: boolean;
  /** Whether an email has already gone to a personal address. */
  emailSent: boolean;

  constructor(response: unknown) {
    super(response);
    this.businessName = this.getResponseProperty("BusinessName");
    this.isFree = this.getResponseProperty("IsFree") ?? false;
    this.emailSent = this.getResponseProperty("EmailSent") ?? false;
  }
}

export class WorkEmailChangeResponse extends BaseResponse {
  businessName: string;
  currentEmail: string;
  newEmail: string;

  constructor(response: unknown) {
    super(response);
    this.businessName = this.getResponseProperty("BusinessName");
    this.currentEmail = this.getResponseProperty("CurrentEmail");
    this.newEmail = this.getResponseProperty("NewEmail");
  }
}

/**
 * Behind the links that JAM Vault emails to a business's staff. The token in the link is what lets someone in, so none
 * of these need them to be signed in.
 */
@Injectable({ providedIn: "root" })
export class PartnerLinksClient {
  private readonly apiService = inject(ApiService);

  getFamilyVaultClaim = async (token: string): Promise<FamilyVaultClaimResponse> =>
    new FamilyVaultClaimResponse(await this.post("/family-vault-claim/details", { token }));

  /** Emails the personal address what it needs to have the family vault. */
  startFamilyVaultClaim = async (
    token: string,
    personalEmail: string,
  ): Promise<FamilyVaultClaimResponse> =>
    new FamilyVaultClaimResponse(
      await this.post("/family-vault-claim/start", { token, personalEmail }),
    );

  /** Uses the offer for the family vault that the person already owns. */
  useFamilyVaultOffer = async (token: string): Promise<FamilyVaultClaimResponse> =>
    new FamilyVaultClaimResponse(await this.post("/family-vault-claim/use-existing", { token }));

  getWorkEmailChange = async (token: string): Promise<WorkEmailChangeResponse> =>
    new WorkEmailChangeResponse(await this.post("/work-email-change/details", { token }));

  answerWorkEmailChange = async (
    token: string,
    answer: "agree" | "refuse",
  ): Promise<WorkEmailChangeResponse> =>
    new WorkEmailChangeResponse(await this.post(`/work-email-change/${answer}`, { token }));

  private post = (path: string, body: Record<string, string>): Promise<unknown> =>
    this.apiService.send("POST", path, body, false, true);
}
