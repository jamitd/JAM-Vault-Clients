import { inject, Injectable } from "@angular/core";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { BaseResponse } from "@bitwarden/common/models/response/base.response";
import { ListResponse } from "@bitwarden/common/models/response/list.response";

export const AccountPlanType = Object.freeze({
  Business: 0,
  Individual: 1,
  Family: 2,
} as const);
export type AccountPlanType = (typeof AccountPlanType)[keyof typeof AccountPlanType];

export const AccountPlanState = Object.freeze({
  Active: 0,
  /** The plan has ended, but still works for {@link GRACE_DAYS} days. */
  Grace: 1,
  /** Items can be viewed and exported, but not added or changed. */
  ViewOnly: 2,
} as const);
export type AccountPlanState = (typeof AccountPlanState)[keyof typeof AccountPlanState];

/** How long an Individual or Family plan keeps working after it ends. Matches the server. */
export const GRACE_DAYS = 14;

export class AccountPlanResponse extends BaseResponse {
  /** The organization that has the plan, or null for the user's own plan. */
  organizationId: string | null;
  type: AccountPlanType;
  state: AccountPlanState;
  /** Whether the plan is the user's own, or belongs to an organization they own. */
  isOwner: boolean;
  /** The moment the plan ends, or null when it has no end date or the user doesn't own it. */
  validUntil: string | null;

  constructor(response: unknown) {
    super(response);
    this.organizationId = this.getResponseProperty("OrganizationId") ?? null;
    this.type = this.getResponseProperty("Type");
    this.state = this.getResponseProperty("State");
    this.isOwner = this.getResponseProperty("IsOwner") ?? false;
    this.validUntil = this.getResponseProperty("ValidUntil") ?? null;
  }
}

@Injectable({ providedIn: "root" })
export class AccountPlansClient {
  private readonly apiService = inject(ApiService);

  /** Gets the plans that cover the signed-in user: their own, and those of their organizations. */
  getPlans = async (): Promise<AccountPlanResponse[]> => {
    const response = await this.apiService.send("GET", "/account/plans", null, true, true);
    return new ListResponse(response, AccountPlanResponse).data;
  };
}
