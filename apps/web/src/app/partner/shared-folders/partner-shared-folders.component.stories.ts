import { ActivatedRoute } from "@angular/router";
import {
  applicationConfig,
  componentWrapperDecorator,
  Meta,
  moduleMetadata,
  StoryObj,
} from "@storybook/angular";
import { of } from "rxjs";

import { CollectionAdminService } from "@bitwarden/admin-console/common";
import { CollectionTypes } from "@bitwarden/common/admin-console/models/collections";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { ToastService } from "@bitwarden/components";

import {
  PartnerSharedFolderResponse,
  PartnerSharedFoldersClient,
} from "./partner-shared-folders.client";
import { PartnerSharedFoldersComponent } from "./partner-shared-folders.component";

const folders = [
  { id: "1", name: "Library", type: CollectionTypes.SharedCollection },
  { id: "2", name: "Marketing and events", type: CollectionTypes.SharedCollection },
  { id: "3", name: "Finance", type: CollectionTypes.SharedCollection },
];
const shown = [
  { collectionId: "1", name: "Library", canEdit: false, studentsAllowed: true },
  { collectionId: "2", name: "Marketing", canEdit: true, studentsAllowed: false },
];

const withFolders = (all: object[], visible: object[] | null) =>
  moduleMetadata({
    providers: [
      { provide: CollectionAdminService, useValue: { collectionAdminViews$: () => of(all) } },
      {
        provide: PartnerSharedFoldersClient,
        useValue: {
          getAll: () =>
            Promise.resolve(visible?.map((v) => new PartnerSharedFolderResponse(v)) ?? null),
        },
      },
    ],
  });

export default {
  title: "Web/Partner/Shared Folders",
  component: PartnerSharedFoldersComponent,
  decorators: [
    applicationConfig({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ organizationId: "org-1" }),
            data: of({ titleId: "sharedFolders" }),
          },
        },
      ],
    }),
    moduleMetadata({
      providers: [
        { provide: AccountService, useValue: { activeAccount$: of({ id: "user-1" }) } },
        { provide: ToastService, useValue: { showToast: () => {} } },
        { provide: ValidationService, useValue: { showError: () => {} } },
      ],
    }),
    componentWrapperDecorator((story) => `<div class="tw-p-6">${story}</div>`),
  ],
} as Meta<PartnerSharedFoldersComponent>;

type Story = StoryObj<PartnerSharedFoldersComponent>;

/** One shared folder has been renamed since the portal was given its name. */
export const Default: Story = { decorators: [withFolders(folders, shown)] };

export const NoSharedFolders: Story = { decorators: [withFolders([], [])] };

export const NotManagedInPortal: Story = { decorators: [withFolders([], null)] };
