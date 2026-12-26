import { ChangeDetectionStrategy, Component, inject } from "@angular/core";

import {
  JamVaultPrices,
  PersonalPlan,
  PlanCheckoutUrls,
  SALES_EMAIL,
} from "@bitwarden/common/billing/types/jam-vault-plans";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { ButtonType, CalloutModule, LinkModule, TypographyModule } from "@bitwarden/components";
import { PricingCardComponent } from "@bitwarden/pricing";
import { I18nPipe } from "@bitwarden/ui-common";

/** The Individual, Family and Business plans, with their prices and how to get each one. */
@Component({
  selector: "app-plan-cards",
  templateUrl: "./plan-cards.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalloutModule, I18nPipe, LinkModule, PricingCardComponent, TypographyModule],
})
export class PlanCardsComponent {
  private readonly i18nService = inject(I18nService);
  private readonly platformUtilsService = inject(PlatformUtilsService);

  protected readonly salesEmail = SALES_EMAIL;
  protected readonly salesEmailLink = `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(
    this.i18nService.t("businessPlanEmailSubject"),
  )}`;
  protected readonly purchasingOpen = Object.values(PlanCheckoutUrls).some((url) => url != null);

  protected readonly individual = {
    price: { amount: JamVaultPrices.individual.annual, cadence: "year" as const },
    button: this.personalPlanButton("individual", "primary"),
    features: [
      this.i18nService.t("builtInVerificationCodes"),
      this.i18nService.t("reportsOnRiskyPasswords"),
      this.i18nService.t("secureFileStorageAndSharing"),
      this.i18nService.t("trustedEmergencyContacts"),
    ],
  };

  protected readonly family = {
    price: { amount: JamVaultPrices.family.annual, cadence: "year" as const },
    button: this.personalPlanButton("family", "secondary"),
    features: [
      this.i18nService.t("familyPlanPeople", JamVaultPrices.family.includedPeople),
      this.i18nService.t(
        "familyPlanExtraPeople",
        JamVaultPrices.family.maxPeople,
        `£${JamVaultPrices.family.extraPersonAnnual}`,
      ),
      this.i18nService.t("familyPlanSharedVaults"),
      this.i18nService.t("familyPlanEverythingInIndividual"),
    ],
  };

  protected readonly business = {
    price: {
      amount: JamVaultPrices.business.monthlyPerUser,
      cadence: "month" as const,
      showPerUser: true,
    },
    button: {
      type: "secondary" as const,
      text: this.i18nService.t("contactUs"),
      href: this.salesEmailLink,
    },
    features: [
      this.i18nService.t("businessPlanAnnualPrice", `£${JamVaultPrices.business.annualPerUser}`),
      this.i18nService.t("businessPlanSharedVaults"),
      this.i18nService.t("businessPlanControls"),
      this.i18nService.t("businessPlanRecovery"),
    ],
  };

  protected buy(plan: PersonalPlan): void {
    const url = PlanCheckoutUrls[plan];
    if (url != null) {
      this.platformUtilsService.launchUri(url);
    }
  }

  private personalPlanButton(plan: PersonalPlan, type: ButtonType) {
    const onSale = PlanCheckoutUrls[plan] != null;
    return {
      type,
      text: this.i18nService.t(onSale ? "buyThisPlan" : "notOnSaleYet"),
      disabled: !onSale,
    };
  }
}
