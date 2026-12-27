import { inject, Injectable, signal } from "@angular/core";
import { firstValueFrom } from "rxjs";

import { OrganizationService } from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import { UserId } from "@bitwarden/user-core";

import {
  AccountPlanResponse,
  AccountPlansClient,
  AccountPlanState,
  GRACE_DAYS,
} from "./account-plans.client";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** What to tell someone whose plan has ended. */
export type PlanNotice =
  /** Nothing in the user's own vault can be added or changed. */
  | { kind: "viewOnly" }
  /** The user's own vault works, but items of these organizations can't be changed. */
  | { kind: "organizationsViewOnly"; organizationNames: string[] }
  /** The plan has ended, but still works until the end of the last day. Both are UTC dates. */
  | { kind: "grace"; endedOn: Date; lastDay: Date };

/** Works out whether the vault is view-only, or soon will be, so that people know before a save is refused. */
@Injectable({ providedIn: "root" })
export class PlanNoticeService {
  private readonly accountPlansClient = inject(AccountPlansClient);
  private readonly organizationService = inject(OrganizationService);

  /** Users who closed a notice, with the kind they closed. Kept until the app restarts. */
  private readonly dismissed = signal<ReadonlySet<string>>(new Set());

  /**
   * Gets the notice to show. Null when every plan works, or when the plans can't be fetched: the server
   * decides what can be saved, so a missing notice never lets anything through.
   */
  async getNotice(userId: UserId): Promise<PlanNotice | null> {
    let plans: AccountPlanResponse[];
    try {
      plans = await this.accountPlansClient.getPlans();
    } catch {
      return null;
    }
    if (plans.every((plan) => plan.state === AccountPlanState.Active)) {
      return null;
    }

    const organizations = (
      await firstValueFrom(this.organizationService.organizations$(userId))
    ).filter((organization) => organization.enabled);

    // An organization without a plan record isn't in the list, and is never view-only.
    const hasOrganizationWithoutPlan = organizations.some(
      (organization) => !plans.some((plan) => plan.organizationId === organization.id),
    );
    if (!hasOrganizationWithoutPlan) {
      if (plans.every((plan) => plan.state === AccountPlanState.ViewOnly)) {
        return { kind: "viewOnly" };
      }

      const endingPlan = plans.find(
        (plan) => plan.isOwner && plan.state === AccountPlanState.Grace && plan.validUntil !== null,
      );
      if (endingPlan && plans.every((plan) => plan.state !== AccountPlanState.Active)) {
        // Plans are stored with the moment they end, which is the start of the day after their last day.
        const end = new Date(endingPlan.validUntil!).getTime() - 1;
        return {
          kind: "grace",
          endedOn: new Date(end),
          lastDay: new Date(end + GRACE_DAYS * DAY_IN_MS),
        };
      }
    }

    const organizationNames = organizations
      .filter((organization) =>
        plans.some(
          (plan) =>
            plan.organizationId === organization.id && plan.state === AccountPlanState.ViewOnly,
        ),
      )
      .map((organization) => organization.name);
    return organizationNames.length > 0
      ? { kind: "organizationsViewOnly", organizationNames }
      : null;
  }

  isDismissed(userId: UserId, notice: PlanNotice): boolean {
    return this.dismissed().has(`${userId}:${notice.kind}`);
  }

  dismiss(userId: UserId, notice: PlanNotice): void {
    this.dismissed.update((dismissed) => new Set([...dismissed, `${userId}:${notice.kind}`]));
  }
}
