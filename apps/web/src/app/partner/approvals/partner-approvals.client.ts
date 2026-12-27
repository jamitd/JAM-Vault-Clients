import { inject, Injectable } from "@angular/core";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { OrganizationUserType } from "@bitwarden/common/admin-console/enums";
import { TwoFactorProviderType } from "@bitwarden/common/auth/enums/two-factor-provider-type";
import { BaseResponse } from "@bitwarden/common/models/response/base.response";
import { OrganizationId } from "@bitwarden/common/types/guid";

export type PartnerChange =
  "join" | "role" | "email" | "left" | "work_vault_off" | "domain" | "closed";

/** Something that the customer portal has asked for and an owner has to answer. */
export class PartnerRequestResponse extends BaseResponse {
  id: string;
  /** Has to be sent back with the answer, so that an owner never answers a request they have not seen. */
  version: string;
  change: PartnerChange;
  isAboutYou: boolean;
  isStudent: boolean;
  requestedAt: Date;
  expiresAt: Date;
  name: string | null;
  email: string | null;
  /** Null when the person has not been invited yet. */
  currentRole: OrganizationUserType | null;
  newRole: OrganizationUserType | null;
  newEmail: string | null;
  leavesAt: Date | null;
  currentDomains: string[];
  newDomains: string[];

  constructor(response: unknown) {
    super(response);
    this.id = this.getResponseProperty("Id");
    this.version = this.getResponseProperty("Version");
    this.change = this.getResponseProperty("Change");
    this.isAboutYou = this.getResponseProperty("IsAboutYou") ?? false;
    this.isStudent = this.getResponseProperty("IsStudent") ?? false;
    this.requestedAt = new Date(this.getResponseProperty("RequestedAt"));
    this.expiresAt = new Date(this.getResponseProperty("ExpiresAt"));
    this.name = this.getResponseProperty("Name") ?? null;
    this.email = this.getResponseProperty("Email") ?? null;
    this.currentRole = this.getResponseProperty("CurrentRole") ?? null;
    this.newRole = this.getResponseProperty("NewRole") ?? null;
    this.newEmail = this.getResponseProperty("NewEmail") ?? null;
    const leavesAt = this.getResponseProperty("LeavesAt");
    this.leavesAt = leavesAt == null ? null : new Date(leavesAt);
    this.currentDomains = this.getResponseProperty("CurrentDomains") ?? [];
    this.newDomains = this.getResponseProperty("NewDomains") ?? [];
  }
}

export class PartnerApprovalsResponse extends BaseResponse {
  /** The kinds of two-step login that the owner has and may approve with. */
  twoFactorProviders: TwoFactorProviderType[];
  requests: PartnerRequestResponse[];

  constructor(response: unknown) {
    super(response);
    this.twoFactorProviders = this.getResponseProperty("TwoFactorProviders") ?? [];
    this.requests = (this.getResponseProperty("Requests") ?? []).map(
      (request: unknown) => new PartnerRequestResponse(request),
    );
  }
}

export class PartnerAnswerResponse extends BaseResponse {
  id: string;
  done: boolean;
  message: string | null;

  constructor(response: unknown) {
    super(response);
    this.id = this.getResponseProperty("Id");
    this.done = this.getResponseProperty("Done") ?? false;
    this.message = this.getResponseProperty("Message") ?? null;
  }
}

/** Where the owners of a business answer what the customer portal has asked for. */
@Injectable({ providedIn: "root" })
export class PartnerApprovalsClient {
  private readonly apiService = inject(ApiService);

  async get(organizationId: OrganizationId): Promise<PartnerApprovalsResponse> {
    return new PartnerApprovalsResponse(
      await this.apiService.send("GET", this.path(organizationId), null, true, true),
    );
  }

  /** What a passkey or security key has to sign to approve. */
  createSecurityKeyChallenge(organizationId: OrganizationId): Promise<unknown> {
    const path = `${this.path(organizationId)}/security-key-challenge`;
    return this.apiService.send("POST", path, null, true, true);
  }

  approve(
    organizationId: OrganizationId,
    requests: PartnerRequestResponse[],
    twoFactorProvider: TwoFactorProviderType,
    twoFactorToken: string,
  ): Promise<PartnerAnswerResponse[]> {
    return this.answer(organizationId, "approve", requests, { twoFactorProvider, twoFactorToken });
  }

  refuse(
    organizationId: OrganizationId,
    requests: PartnerRequestResponse[],
  ): Promise<PartnerAnswerResponse[]> {
    return this.answer(organizationId, "refuse", requests);
  }

  private async answer(
    organizationId: OrganizationId,
    answer: "approve" | "refuse",
    requests: PartnerRequestResponse[],
    proof: object = {},
  ): Promise<PartnerAnswerResponse[]> {
    const body = { ...proof, requests: requests.map(({ id, version }) => ({ id, version })) };
    const path = `${this.path(organizationId)}/${answer}`;
    const response = await this.apiService.send("POST", path, body, true, true);
    return response.results.map((result: unknown) => new PartnerAnswerResponse(result));
  }

  private path(organizationId: OrganizationId): string {
    return `/organizations/${organizationId}/portal-approvals`;
  }
}
