import { ActivatedRoute, provideRouter, withHashLocation } from "@angular/router";
import {
  applicationConfig,
  componentWrapperDecorator,
  Meta,
  moduleMetadata,
  StoryObj,
} from "@storybook/angular";
import { of } from "rxjs";

import { OrganizationUserType } from "@bitwarden/common/admin-console/enums";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { TwoFactorProviderType } from "@bitwarden/common/auth/enums/two-factor-provider-type";
import { ErrorResponse } from "@bitwarden/common/models/response/error.response";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { ToastService } from "@bitwarden/components";

import { PartnerApprovalsClient, PartnerApprovalsResponse } from "./partner-approvals.client";
import { PartnerApprovalsComponent } from "./partner-approvals.component";

const dates = { requestedAt: "2027-03-01T09:00:00Z", expiresAt: "2027-03-08T09:00:00Z" };
const requests = [
  {
    id: "1",
    change: "join",
    name: "Alex Example",
    email: "alex@example.com",
    newRole: OrganizationUserType.Admin,
    ...dates,
  },
  {
    id: "2",
    change: "left",
    name: "Beth Example",
    email: "beth@example.com",
    leavesAt: "2027-03-31T00:00:00Z",
    ...dates,
  },
  {
    id: "3",
    change: "email",
    name: "Sam Owner",
    email: "sam@example.com",
    newEmail: "sam.owner@example.com",
    isAboutYou: true,
    ...dates,
  },
  {
    id: "4",
    change: "domain",
    currentDomains: ["example.com"],
    newDomains: ["example.org"],
    ...dates,
  },
];

const withClient = (get: () => Promise<PartnerApprovalsResponse>) =>
  moduleMetadata({ providers: [{ provide: PartnerApprovalsClient, useValue: { get } }] });

const withRequests = (
  shown: object[],
  twoFactorProviders = [TwoFactorProviderType.WebAuthn, TwoFactorProviderType.Authenticator],
) =>
  withClient(() =>
    Promise.resolve(new PartnerApprovalsResponse({ twoFactorProviders, requests: shown })),
  );

export default {
  title: "Web/Partner/Portal Requests",
  component: PartnerApprovalsComponent,
  decorators: [
    applicationConfig({ providers: [provideRouter([], withHashLocation())] }),
    moduleMetadata({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ organizationId: "org-1" }),
            data: of({ titleId: "portalRequests" }),
          },
        },
        { provide: AccountService, useValue: { activeAccount$: of({ id: "user-1" }) } },
        { provide: ToastService, useValue: { showToast: () => {} } },
        { provide: ValidationService, useValue: { showError: () => {} } },
      ],
    }),
    componentWrapperDecorator((story) => `<div class="tw-p-6">${story}</div>`),
  ],
} as Meta<PartnerApprovalsComponent>;

type Story = StoryObj<PartnerApprovalsComponent>;

export const Waiting: Story = { decorators: [withRequests(requests)] };

/** Codes by email do not count, so this owner can only refuse. */
export const NeedsTwoStepLogin: Story = { decorators: [withRequests(requests, [])] };

export const NothingWaiting: Story = { decorators: [withRequests([])] };

export const NotManagedInPortal: Story = {
  decorators: [withClient(() => Promise.reject(new ErrorResponse({ message: "No" }, 404)))],
};
