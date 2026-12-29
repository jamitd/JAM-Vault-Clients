import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, ParamMap } from "@angular/router";
import { combineLatest, concatMap, firstValueFrom } from "rxjs";

import { CollectionAdminService } from "@bitwarden/admin-console/common";
import {
  getOrganizationById,
  OrganizationService,
} from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import {
  CollectionAccessSelectionView,
  CollectionAdminView,
  CollectionTypes,
} from "@bitwarden/common/admin-console/models/collections";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { getUserId } from "@bitwarden/common/auth/services/account.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { CollectionId, OrganizationId } from "@bitwarden/common/types/guid";
import {
  AsyncActionsModule,
  ButtonModule,
  CalloutModule,
  ContainerComponent,
  IconModule,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

import { HeaderModule } from "../../layouts/header/header.module";

import { readSharedFolderRequest, SharedFolderRequest } from "./shared-folder-request";

/**
 * Makes a shared folder that another of the business's systems asked for with a link. The name has to be encrypted
 * with the business's key, which that system must never have, so it is made here by someone who is signed in.
 * Opening the link changes nothing until they agree.
 */
@Component({
  selector: "app-new-shared-folder",
  templateUrl: "./new-shared-folder.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncActionsModule,
    ButtonModule,
    CalloutModule,
    ContainerComponent,
    HeaderModule,
    I18nPipe,
    IconModule,
    TypographyModule,
  ],
})
export class NewSharedFolderComponent {
  private readonly accountService = inject(AccountService);
  private readonly collectionAdminService = inject(CollectionAdminService);
  private readonly organizationService = inject(OrganizationService);
  private readonly platformUtilsService = inject(PlatformUtilsService);
  private readonly validationService = inject(ValidationService);

  private readonly organizationId = signal<OrganizationId | undefined>(undefined);
  private readonly folders = signal<CollectionAdminView[] | undefined>(undefined);

  /** Null when the link is no use. */
  protected readonly request = signal<SharedFolderRequest | null | undefined>(undefined);
  protected readonly loaded = computed(() => this.folders() !== undefined);
  protected readonly existing = computed(() =>
    this.folders()?.find((folder) => folder.externalId === this.request()?.externalId),
  );
  protected readonly parent = computed(() =>
    this.folders()?.find((folder) => folder.name === this.request()?.parent),
  );

  constructor() {
    const route = inject(ActivatedRoute);
    combineLatest([route.params, route.queryParamMap])
      .pipe(
        concatMap(([params, query]) => this.load(params.organizationId as OrganizationId, query)),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected readonly create = async () => {
    const { name, externalId } = this.request()!;
    // Somebody else may have made it since the page was opened.
    await this.loadFolders();
    if (this.existing()) {
      return;
    }

    const userId = await firstValueFrom(getUserId(this.accountService.activeAccount$));
    const organizationId = this.organizationId()!;
    const organization = await firstValueFrom(
      this.organizationService.organizations$(userId).pipe(getOrganizationById(organizationId)),
    );
    const parent = this.parent();
    const folder = new CollectionAdminView({
      id: "" as CollectionId,
      organizationId,
      name: parent ? `${parent.name}/${name}` : name,
    });
    folder.externalId = externalId;
    folder.groups = parent?.groups ?? [];
    folder.users = parent?.users ?? [];
    // Somebody has to be able to manage it.
    if (![...folder.groups, ...folder.users].some((access) => access.manage)) {
      const id = organization!.organizationUserId!;
      folder.users = [
        ...folder.users.filter((user) => user.id !== id),
        new CollectionAccessSelectionView({
          id,
          readOnly: false,
          hidePasswords: false,
          manage: true,
        }),
      ];
    }

    const created = await this.collectionAdminService.create(folder, userId);
    this.goBack(created.id);
  };

  protected readonly useExisting = () => this.goBack(this.existing()!.id);

  private goBack(folderId: string) {
    const address = new URL(this.request()!.returnTo);
    address.searchParams.set("folder", folderId);
    this.platformUtilsService.launchUri(address.href, { sameWindow: true });
  }

  private async load(organizationId: OrganizationId, query: ParamMap) {
    this.organizationId.set(organizationId);
    this.folders.set(undefined);
    this.request.set(readSharedFolderRequest(query, window.location.href));
    if (!this.request()) {
      return;
    }

    try {
      await this.loadFolders();
    } catch (error) {
      this.validationService.showError(error);
    }
  }

  private async loadFolders() {
    const userId = await firstValueFrom(getUserId(this.accountService.activeAccount$));
    const folders = await firstValueFrom(
      this.collectionAdminService.collectionAdminViews$(this.organizationId()!, userId),
    );
    this.folders.set(folders.filter((folder) => folder.type === CollectionTypes.SharedCollection));
  }
}
