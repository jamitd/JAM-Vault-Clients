import { ActivatedRoute, provideRouter } from "@angular/router";
import {
  applicationConfig,
  componentWrapperDecorator,
  Meta,
  moduleMetadata,
  StoryObj,
} from "@storybook/angular";
import { of } from "rxjs";

import { OrganizationService } from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import { OrgDomainApiServiceAbstraction } from "@bitwarden/common/admin-console/abstractions/organization-domain/org-domain-api.service.abstraction";
import { OrganizationDomainResponse } from "@bitwarden/common/admin-console/abstractions/organization-domain/responses/organization-domain.response";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { DialogService, ToastService } from "@bitwarden/components";

import { PartnerSharedFoldersClient } from "../../../../partner/shared-folders/partner-shared-folders.client";

import { MicrosoftSsoApiService } from "./microsoft-sso-api.service";
import { MicrosoftSsoComponent } from "./microsoft-sso.component";
import { MicrosoftSsoResponse } from "./microsoft-sso.response";

const ORG_ID = "org-1";
const TENANT_ID = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed";

const pendingDomain = new OrganizationDomainResponse({
  id: "domain-1",
  domainName: "acme.example",
  txt: "bw=Zm9yIHRoZSBzdG9yeSBvbmx5",
});
const verifiedDomain = new OrganizationDomainResponse({
  id: "domain-2",
  domainName: "acme.example",
  txt: "bw=Zm9yIHRoZSBzdG9yeSBvbmx5",
  verifiedDate: "2026-01-01T00:00:00Z",
});

function providers(
  settings: Partial<MicrosoftSsoResponse>,
  domains: OrganizationDomainResponse[],
  isOwner = true,
) {
  const response = new MicrosoftSsoResponse({
    available: true,
    enabled: false,
    clientId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
    approvedUrl: "https://vault.example.com/identity/sso/Approved",
    ...settings,
  });
  return moduleMetadata({
    providers: [
      {
        provide: ActivatedRoute,
        useValue: {
          params: of({ organizationId: ORG_ID }),
          data: of({ titleId: "signInWithMicrosoft" }),
        },
      },
      { provide: AccountService, useValue: { activeAccount$: of({ id: "user-1" }) } },
      {
        provide: OrganizationService,
        useValue: { organizations$: () => of([{ id: ORG_ID, isOwner }]) },
      },
      {
        provide: MicrosoftSsoApiService,
        useValue: {
          get: () => Promise.resolve(response),
          update: () => Promise.resolve(response),
        },
      },
      {
        provide: PartnerSharedFoldersClient,
        useValue: { usesCustomerPortal: () => Promise.resolve(false) },
      },
      {
        provide: OrgDomainApiServiceAbstraction,
        useValue: {
          getAllByOrgId: () => Promise.resolve(domains),
          post: () => Promise.resolve(pendingDomain),
          verify: () => Promise.resolve(verifiedDomain),
          delete: () => Promise.resolve(),
        },
      },
      { provide: DialogService, useValue: { openSimpleDialog: () => Promise.resolve(false) } },
      { provide: PlatformUtilsService, useValue: { copyToClipboard: () => {} } },
      { provide: ToastService, useValue: { showToast: () => {} } },
      { provide: ValidationService, useValue: { showError: () => {} } },
    ],
  });
}

export default {
  title: "Admin Console/Organizations/Settings/Sign in with Microsoft",
  component: MicrosoftSsoComponent,
  decorators: [
    applicationConfig({ providers: [provideRouter([])] }),
    componentWrapperDecorator((story) => `<div class="tw-p-6">${story}</div>`),
  ],
} as Meta<MicrosoftSsoComponent>;

type Story = StoryObj<MicrosoftSsoComponent>;

/** An owner who has added a domain and still has to verify it. */
export const SettingUp: Story = {
  decorators: [providers({}, [pendingDomain])],
};

/** Turned on, with a verified domain. */
export const TurnedOn: Story = {
  decorators: [
    providers({ enabled: true, tenantId: TENANT_ID, identifier: "acme.example" }, [verifiedDomain]),
  ],
};

/** Admins can look, but only owners can change the settings. */
export const ReadOnlyForAdmins: Story = {
  decorators: [providers({ enabled: true, tenantId: TENANT_ID }, [verifiedDomain], false)],
};

/** The server has no app registration with Microsoft. */
export const NotAvailable: Story = {
  decorators: [providers({ available: false, clientId: null, approvedUrl: null }, [])],
};
