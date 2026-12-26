import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterModule } from "@angular/router";

import { JamVaultPrices } from "@bitwarden/common/billing/types/jam-vault-plans";
import { IconModule, LinkModule, TableModule, TypographyModule } from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { PlanCardsComponent } from "./plan-cards.component";

/** Which plans have a feature, by the feature's message key. */
type FeatureRow = { labelKey: string; individual: boolean; family: boolean; business: boolean };

const everyPlan = { individual: true, family: true, business: true };
const sharedPlans = { individual: false, family: true, business: true };
const businessOnly = { individual: false, family: false, business: true };

/** Public page that shows JAM Vault's plans and compares them. */
@Component({
  templateUrl: "./plans.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    I18nPipe,
    IconModule,
    LinkModule,
    PlanCardsComponent,
    RouterModule,
    TableModule,
    TypographyModule,
  ],
})
export class PlansComponent {
  protected readonly familyPeople = [
    JamVaultPrices.family.includedPeople,
    JamVaultPrices.family.maxPeople,
  ] as const;

  protected readonly plans = ["individual", "family", "business"] as const;

  protected readonly features: FeatureRow[] = [
    { labelKey: "planFeatureUnlimitedItems", ...everyPlan },
    { labelKey: "planFeatureApps", ...everyPlan },
    { labelKey: "planFeatureGenerator", ...everyPlan },
    { labelKey: "planFeatureVerificationCodes", ...everyPlan },
    { labelKey: "planFeatureAttachments", ...everyPlan },
    { labelKey: "planFeatureSend", ...everyPlan },
    { labelKey: "planFeatureReports", ...everyPlan },
    { labelKey: "planFeatureEmergencyAccess", ...everyPlan },
    { labelKey: "planFeatureSharedVaults", ...sharedPlans },
    { labelKey: "planFeatureGroups", ...businessOnly },
    { labelKey: "planFeaturePolicies", ...businessOnly },
    { labelKey: "planFeatureEventLog", ...businessOnly },
    { labelKey: "planFeatureRecovery", ...businessOnly },
    { labelKey: "planFeatureCustomRoles", ...businessOnly },
  ];
}
