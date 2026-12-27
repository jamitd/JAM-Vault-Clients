import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  withHashLocation,
} from "@angular/router";
import { applicationConfig, Meta, moduleMetadata, StoryObj } from "@storybook/angular";
import { userEvent, within } from "storybook/test";

import { ErrorResponse } from "@bitwarden/common/models/response/error.response";

import { FamilyVaultClaimComponent } from "./family-vault-claim.component";
import { PartnerLinksClient } from "./partner-links.client";

const claim = { businessName: "Example Ltd", isFree: true, emailSent: false };

const withClient = (client: Partial<PartnerLinksClient>) =>
  moduleMetadata({ providers: [{ provide: PartnerLinksClient, useValue: client }] });

export default {
  title: "Web/Partner/Family Vault Claim",
  component: FamilyVaultClaimComponent,
  decorators: [
    applicationConfig({ providers: [provideRouter([], withHashLocation())] }),
    moduleMetadata({
      imports: [FamilyVaultClaimComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: "token" }) } },
        },
      ],
    }),
  ],
} as Meta<FamilyVaultClaimComponent>;

type Story = StoryObj<FamilyVaultClaimComponent>;

const client = (overrides: Partial<typeof claim> = {}) =>
  withClient({
    getFamilyVaultClaim: () => Promise.resolve({ ...claim, ...overrides } as never),
    startFamilyVaultClaim: () => Promise.resolve({ ...claim, ...overrides } as never),
  });

export const Free: Story = { decorators: [client()] };

export const HalfPrice: Story = { decorators: [client({ isFree: false })] };

/** The person came back to the link after an email had gone. */
export const EmailAlreadySent: Story = { decorators: [client({ emailSent: true })] };

export const EmailSent: Story = {
  decorators: [client()],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByRole("textbox"), "sam@example.com");
    await userEvent.click(canvas.getByRole("button"));
    await canvas.findByRole("status");
  },
};

/** The link is too old, or was already used. */
export const Expired: Story = {
  decorators: [
    withClient({
      getFamilyVaultClaim: () => Promise.reject(new ErrorResponse({ message: "Expired" }, 400)),
    }),
  ],
};
