import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import { concatMap, firstValueFrom, lastValueFrom } from "rxjs";

import { CollectionAdminService } from "@bitwarden/admin-console/common";
import {
  CollectionAdminView,
  CollectionTypes,
} from "@bitwarden/common/admin-console/models/collections";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { getUserId } from "@bitwarden/common/auth/services/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { OrganizationId } from "@bitwarden/common/types/guid";
import {
  AsyncActionsModule,
  BadgeModule,
  ButtonModule,
  ContainerComponent,
  DialogService,
  IconModule,
  TableModule,
  ToastService,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { HeaderModule } from "../../layouts/header/header.module";

import {
  PartnerSharedFolderResponse,
  PartnerSharedFoldersClient,
} from "./partner-shared-folders.client";
import { SharedFolderDialogComponent } from "./shared-folder-dialog.component";

type Row = { folder: CollectionAdminView; shown?: PartnerSharedFolderResponse };

/** Where the owners and admins of a business choose which shared folders the customer portal can see. */
@Component({
  selector: "app-partner-shared-folders",
  templateUrl: "./partner-shared-folders.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    BadgeModule,
    ButtonModule,
    ContainerComponent,
    HeaderModule,
    I18nPipe,
    IconModule,
    TableModule,
    TypographyModule,
  ],
})
export class PartnerSharedFoldersComponent {
  private readonly accountService = inject(AccountService);
  private readonly client = inject(PartnerSharedFoldersClient);
  private readonly collectionAdminService = inject(CollectionAdminService);
  private readonly dialogService = inject(DialogService);
  private readonly i18nService = inject(I18nService);
  private readonly toastService = inject(ToastService);
  private readonly validationService = inject(ValidationService);

  private readonly organizationId = signal<OrganizationId | undefined>(undefined);
  private readonly folders = signal<CollectionAdminView[] | undefined>(undefined);
  private readonly shown = signal<PartnerSharedFolderResponse[]>([]);

  /** The portal does not manage this business, so there is nobody to show anything to. */
  protected readonly notManaged = signal(false);

  protected readonly rows = computed<Row[] | undefined>(() =>
    this.folders()?.map((folder) => ({
      folder,
      shown: this.shown().find((shown) => shown.collectionId === folder.id),
    })),
  );

  constructor() {
    inject(ActivatedRoute)
      .params.pipe(
        concatMap((params) => this.load(params.organizationId as OrganizationId)),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected readonly change = (row: Row) => async () => {
    const dialog = SharedFolderDialogComponent.open(this.dialogService, {
      organizationId: this.organizationId()!,
      collectionId: row.folder.id,
      name: row.folder.name,
      shown: row.shown,
    });
    if (await lastValueFrom(dialog.closed)) {
      await this.showSaved();
    }
  };

  protected readonly sendNewName = (row: Row) => async () => {
    const { canEdit, studentsAllowed } = row.shown!;
    await this.client.show(this.organizationId()!, row.folder.id, {
      name: row.folder.name,
      canEdit,
      studentsAllowed,
    });
    await this.showSaved();
  };

  protected readonly hide = (row: Row) => async () => {
    const confirmed = await this.dialogService.openSimpleDialog({
      title: { key: "hideSharedFolderTitle", placeholders: [row.folder.name] },
      content: { key: "hideSharedFolderDesc" },
      acceptButtonText: { key: "hide" },
      type: "warning",
    });
    if (confirmed) {
      await this.client.hide(this.organizationId()!, row.folder.id);
      await this.showSaved();
    }
  };

  private async showSaved() {
    this.toastService.showToast({
      variant: "success",
      message: this.i18nService.t("portalSharedFolderSaved"),
    });
    this.shown.set((await this.client.getAll(this.organizationId()!)) ?? []);
  }

  private async load(organizationId: OrganizationId) {
    this.organizationId.set(organizationId);
    this.folders.set(undefined);
    try {
      const shown = await this.client.getAll(organizationId);
      this.notManaged.set(shown == null);
      if (shown == null) {
        return;
      }

      const userId = await firstValueFrom(getUserId(this.accountService.activeAccount$));
      const folders = await firstValueFrom(
        this.collectionAdminService.collectionAdminViews$(organizationId, userId),
      );
      this.shown.set(shown);
      this.folders.set(
        folders
          .filter((folder) => folder.type === CollectionTypes.SharedCollection)
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
    } catch (error) {
      this.validationService.showError(error);
    }
  }
}
