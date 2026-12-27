import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule } from "@angular/forms";

import { CollectionId, OrganizationId } from "@bitwarden/common/types/guid";
import {
  AsyncActionsModule,
  ButtonModule,
  CalloutModule,
  CheckboxModule,
  DIALOG_DATA,
  DialogModule,
  DialogRef,
  DialogService,
  FormFieldModule,
  RadioButtonModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import {
  PartnerSharedFolderResponse,
  PartnerSharedFoldersClient,
} from "./partner-shared-folders.client";

export type SharedFolderDialogData = {
  organizationId: OrganizationId;
  collectionId: CollectionId;
  name: string;
  /** Undefined when the portal cannot see the shared folder yet. */
  shown?: PartnerSharedFolderResponse;
};

/** Shows one shared folder in the customer portal, or changes what the portal can do with it. */
@Component({
  templateUrl: "./shared-folder-dialog.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    ButtonModule,
    CalloutModule,
    CheckboxModule,
    DialogModule,
    FormFieldModule,
    I18nPipe,
    RadioButtonModule,
    ReactiveFormsModule,
  ],
})
export class SharedFolderDialogComponent {
  protected readonly data = inject<SharedFolderDialogData>(DIALOG_DATA);
  private readonly client = inject(PartnerSharedFoldersClient);
  private readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);

  protected readonly formGroup = new FormGroup({
    canEdit: new FormControl(this.data.shown?.canEdit ?? false, { nonNullable: true }),
    studentsAllowed: new FormControl(this.data.shown?.studentsAllowed ?? false, {
      nonNullable: true,
    }),
  });

  static open(dialogService: DialogService, data: SharedFolderDialogData) {
    return dialogService.open<boolean, SharedFolderDialogData>(SharedFolderDialogComponent, {
      data,
    });
  }

  protected readonly submit = async () => {
    const { organizationId, collectionId, name } = this.data;
    await this.client.show(organizationId, collectionId, {
      name,
      ...this.formGroup.getRawValue(),
    });
    await this.dialogRef.close(true);
  };
}
