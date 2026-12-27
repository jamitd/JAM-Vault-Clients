import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { applicationConfig, Meta, moduleMetadata, StoryObj } from "@storybook/angular";

import { DIALOG_DATA, DialogRef } from "@bitwarden/components";

import { PartnerSharedFoldersClient } from "./partner-shared-folders.client";
import { SharedFolderDialogComponent } from "./shared-folder-dialog.component";

const withData = (shown?: object) =>
  moduleMetadata({
    providers: [
      {
        provide: DIALOG_DATA,
        useValue: { organizationId: "org-1", collectionId: "1", name: "Library", shown },
      },
    ],
  });

export default {
  title: "Web/Partner/Shared Folder Dialog",
  component: SharedFolderDialogComponent,
  decorators: [
    applicationConfig({ providers: [provideNoopAnimations()] }),
    moduleMetadata({
      providers: [
        { provide: DialogRef, useValue: { close: () => {} } },
        { provide: PartnerSharedFoldersClient, useValue: { show: () => Promise.resolve() } },
      ],
    }),
  ],
} as Meta<SharedFolderDialogComponent>;

type Story = StoryObj<SharedFolderDialogComponent>;

export const Showing: Story = { decorators: [withData()] };

export const Changing: Story = {
  decorators: [withData({ canEdit: true, studentsAllowed: true })],
};
