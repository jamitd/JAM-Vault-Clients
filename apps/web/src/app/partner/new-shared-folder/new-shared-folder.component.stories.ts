import { ActivatedRoute, convertToParamMap } from "@angular/router";
import {
  applicationConfig,
  componentWrapperDecorator,
  Meta,
  moduleMetadata,
  StoryObj,
} from "@storybook/angular";
import { of } from "rxjs";

import { CollectionAdminService } from "@bitwarden/admin-console/common";
import { OrganizationService } from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import { CollectionTypes } from "@bitwarden/common/admin-console/models/collections";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";

import { NewSharedFolderComponent } from "./new-shared-folder.component";

const withLink = (folders: object[], link = {}) => [
  applicationConfig({
    providers: [
      {
        provide: ActivatedRoute,
        useValue: {
          params: of({ organizationId: "org-1" }),
          data: of({ titleId: "newSharedFolder" }),
          queryParamMap: of(
            convertToParamMap({
              name: "Acme Ltd",
              externalId: "crm-12",
              parent: "Customers",
              returnTo: `https://${window.location.host}/done`,
              ...link,
            }),
          ),
        },
      },
    ],
  }),
  moduleMetadata({
    providers: [
      {
        provide: CollectionAdminService,
        useValue: {
          collectionAdminViews$: () =>
            of(folders.map((f) => ({ type: CollectionTypes.SharedCollection, ...f }))),
          create: () => Promise.resolve({ id: "new" }),
        },
      },
    ],
  }),
];

export default {
  title: "Web/Partner/New Shared Folder",
  component: NewSharedFolderComponent,
  decorators: [
    moduleMetadata({
      providers: [
        { provide: AccountService, useValue: { activeAccount$: of({ id: "user-1" }) } },
        {
          provide: OrganizationService,
          useValue: { organizations$: () => of([{ id: "org-1", organizationUserId: "me" }]) },
        },
        { provide: PlatformUtilsService, useValue: { launchUri: () => {} } },
        { provide: ValidationService, useValue: { showError: () => {} } },
      ],
    }),
    componentWrapperDecorator((story) => `<div class="tw-p-6">${story}</div>`),
  ],
} as Meta<NewSharedFolderComponent>;

type Story = StoryObj<NewSharedFolderComponent>;

export const Default: Story = { decorators: withLink([{ id: "1", name: "Customers" }]) };

/** The link names a parent that has not been made, so only the person themselves gets access. */
export const NoParent: Story = { decorators: withLink([]) };

export const AlreadyMade: Story = {
  decorators: withLink([{ id: "2", name: "Customers/Acme Ltd", externalId: "crm-12" }]),
};

export const BadLink: Story = { decorators: withLink([], { returnTo: "https://example.test/" }) };
