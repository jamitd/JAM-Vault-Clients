import { importProvidersFrom } from "@angular/core";
import { provideRouter } from "@angular/router";
import { applicationConfig, Meta, moduleMetadata, StoryObj } from "@storybook/angular";
import { of } from "rxjs";

import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { BillingAccountProfileStateService } from "@bitwarden/common/billing/abstractions";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";

import { PreloadedEnglishI18nModule } from "../../../core/tests";

import { SelfHostedPremiumComponent } from "./self-hosted-premium.component";

export default {
  title: "Billing/Individual/Self-Hosted Premium",
  component: SelfHostedPremiumComponent,
  decorators: [
    moduleMetadata({
      providers: [
        {
          provide: AccountService,
          useValue: { activeAccount$: of({ id: "user-1", email: "user@example.com" }) },
        },
        {
          provide: BillingAccountProfileStateService,
          useValue: { hasPremiumPersonally$: () => of(false) },
        },
        { provide: PlatformUtilsService, useValue: { launchUri: () => {} } },
      ],
    }),
    applicationConfig({
      providers: [importProvidersFrom(PreloadedEnglishI18nModule), provideRouter([])],
    }),
  ],
} as Meta<SelfHostedPremiumComponent>;

type Story = StoryObj<SelfHostedPremiumComponent>;

/** The upgrade page, with the Individual, Family and Business plans. */
export const Default: Story = {};
