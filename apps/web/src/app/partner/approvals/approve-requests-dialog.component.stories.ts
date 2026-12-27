import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { applicationConfig, Meta, moduleMetadata, StoryObj } from "@storybook/angular";
import { of } from "rxjs";

import { WINDOW } from "@bitwarden/angular/services/injection-tokens";
import { TwoFactorProviderType } from "@bitwarden/common/auth/enums/two-factor-provider-type";
import { EnvironmentService } from "@bitwarden/common/platform/abstractions/environment.service";
import { DIALOG_DATA, DialogRef } from "@bitwarden/components";

import { ApproveRequestsDialogComponent } from "./approve-requests-dialog.component";
import { PartnerApprovalsClient } from "./partner-approvals.client";

const withProviders = (...providers: TwoFactorProviderType[]) =>
  moduleMetadata({
    providers: [
      {
        provide: DIALOG_DATA,
        useValue: {
          organizationId: "org-1",
          requests: [],
          titles: ["Add Alex Example as Admin", "Remove Beth Example, who is leaving"],
          providers,
        },
      },
    ],
  });

export default {
  title: "Web/Partner/Approve Requests Dialog",
  component: ApproveRequestsDialogComponent,
  decorators: [
    applicationConfig({ providers: [provideNoopAnimations()] }),
    moduleMetadata({
      providers: [
        { provide: DialogRef, useValue: { close: () => {} } },
        {
          provide: EnvironmentService,
          useValue: { environment$: of({ getWebVaultUrl: () => "https://vault.example.com" }) },
        },
        { provide: PartnerApprovalsClient, useValue: { approve: () => Promise.resolve([]) } },
        { provide: WINDOW, useValue: window },
      ],
    }),
  ],
} as Meta<ApproveRequestsDialogComponent>;

type Story = StoryObj<ApproveRequestsDialogComponent>;

export const AuthenticatorApp: Story = {
  decorators: [withProviders(TwoFactorProviderType.Authenticator)],
};

export const YubiKey: Story = { decorators: [withProviders(TwoFactorProviderType.Yubikey)] };

export const SeveralKinds: Story = {
  decorators: [
    withProviders(
      TwoFactorProviderType.WebAuthn,
      TwoFactorProviderType.Authenticator,
      TwoFactorProviderType.Yubikey,
    ),
  ],
};
