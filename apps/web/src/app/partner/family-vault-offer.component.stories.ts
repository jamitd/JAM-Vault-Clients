import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  withHashLocation,
} from "@angular/router";
import { applicationConfig, Meta, moduleMetadata, StoryObj } from "@storybook/angular";
import { userEvent, within } from "storybook/test";

import { ErrorResponse } from "@bitwarden/common/models/response/error.response";

import { FamilyVaultOfferComponent } from "./family-vault-offer.component";
import { PartnerLinksClient } from "./partner-links.client";

const claim = { businessName: "Example Ltd", isFree: true, emailSent: false };

const withClient = (client: Partial<PartnerLinksClient>) =>
  moduleMetadata({ providers: [{ provide: PartnerLinksClient, useValue: client }] });

export default {
  title: "Web/Partner/Family Vault Offer",
  component: FamilyVaultOfferComponent,
  decorators: [
    applicationConfig({ providers: [provideRouter([], withHashLocation())] }),
    moduleMetadata({
      imports: [FamilyVaultOfferComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: "token" }) } },
        },
      ],
    }),
  ],
} as Meta<FamilyVaultOfferComponent>;

type Story = StoryObj<FamilyVaultOfferComponent>;

const client = (overrides: Partial<typeof claim> = {}) =>
  withClient({
    getFamilyVaultClaim: () => Promise.resolve({ ...claim, ...overrides } as never),
    useFamilyVaultOffer: () => Promise.resolve({ ...claim, ...overrides } as never),
  });

export const Free: Story = { decorators: [client()] };

export const HalfPrice: Story = { decorators: [client({ isFree: false })] };

export const Used: Story = {
  decorators: [client()],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button"));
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
