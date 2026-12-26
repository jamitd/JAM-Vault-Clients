import { inject, Injectable } from "@angular/core";
import { firstValueFrom } from "rxjs";

import { OrganizationService } from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import { Organization } from "@bitwarden/common/admin-console/models/domain/organization";
import { BillingAccountProfileStateService } from "@bitwarden/common/billing/abstractions/account/billing-account-profile-state.service";
import { ProductTierType } from "@bitwarden/common/billing/enums";
import { ErrorResponse } from "@bitwarden/common/models/response/error.response";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import { UserId } from "@bitwarden/user-core";

import {
  AccountPlansClient,
  AccountPlanState,
  AccountPlanType,
  GRACE_DAYS,
} from "../clients/account-plans.client";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** A plan that covers the user, ready to show. */
export type CustomerPlan = {
  type: AccountPlanType;
  state: AccountPlanState;
  isOwner: boolean;
  /** The name of the family or business that has the plan. */
  organizationName?: string;
  /**
   * The last day of the plan, as a UTC date. Null when the plan has no end date, and undefined when it
   * isn't known or the user isn't the plan's owner.
   */
  lastDay?: Date | null;
  /** The last day that an ended plan still works, as a UTC date. */
  graceLastDay?: Date;
};

@Injectable({ providedIn: "root" })
export class AccountPlansService {
  private readonly accountPlansClient = inject(AccountPlansClient);
  private readonly billingAccountProfileStateService = inject(BillingAccountProfileStateService);
  private readonly logService = inject(LogService);
  private readonly organizationService = inject(OrganizationService);

  /** Gets the plans that cover the user, with the ones they own first. Empty when there are none. */
  async getPlans(userId: UserId): Promise<CustomerPlan[]> {
    const organizations = await firstValueFrom(this.organizationService.organizations$(userId));
    const plans = await this.getRecordedPlans(organizations);
    if (plans.length > 0) {
      return plans.sort((a, b) => Number(b.isOwner) - Number(a.isOwner));
    }
    return await this.getPlansWithoutRecord(userId, organizations);
  }

  private async getRecordedPlans(organizations: Organization[]): Promise<CustomerPlan[]> {
    try {
      const plans = await this.accountPlansClient.getPlans();
      return plans.map((plan) => ({
        type: plan.type,
        state: plan.state,
        isOwner: plan.isOwner,
        organizationName: organizations.find((o) => o.id === plan.organizationId)?.name,
        lastDay: plan.isOwner ? this.toLastDay(plan.validUntil) : undefined,
        graceLastDay:
          plan.isOwner && plan.state === AccountPlanState.Grace
            ? (this.toLastDay(plan.validUntil, GRACE_DAYS) ?? undefined)
            : undefined,
      }));
    } catch (error) {
      // A server without this endpoint answers 404
      if (!(error instanceof ErrorResponse && error.statusCode === 404)) {
        this.logService.error("Failed to fetch the account's plans", error);
      }
      return [];
    }
  }

  /** Accounts set up with a licence file have no plan record, so their end date isn't known. */
  private async getPlansWithoutRecord(
    userId: UserId,
    organizations: Organization[],
  ): Promise<CustomerPlan[]> {
    const hasPremiumPersonally = await firstValueFrom(
      this.billingAccountProfileStateService.hasPremiumPersonally$(userId),
    );
    if (hasPremiumPersonally) {
      return [{ type: AccountPlanType.Individual, state: AccountPlanState.Active, isOwner: true }];
    }

    return organizations
      .filter((o) => o.enabled && o.usersGetPremium)
      .map((o) => ({
        type:
          o.productTierType === ProductTierType.Families
            ? AccountPlanType.Family
            : AccountPlanType.Business,
        state: AccountPlanState.Active,
        isOwner: o.isOwner,
        organizationName: o.name,
      }));
  }

  /** Plans are stored with the moment they end, which is the start of the day after their last day. */
  private toLastDay(validUntil: string | null, extraDays = 0): Date | null {
    return validUntil == null
      ? null
      : new Date(new Date(validUntil).getTime() + extraDays * DAY_IN_MS - 1);
  }
}
