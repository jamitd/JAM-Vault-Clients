import { inject, Injectable } from "@angular/core";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { BaseResponse } from "@bitwarden/common/models/response/base.response";
import { ErrorResponse } from "@bitwarden/common/models/response/error.response";
import { CollectionId, OrganizationId } from "@bitwarden/common/types/guid";

/** A shared folder that the customer portal can see. */
export class PartnerSharedFolderResponse extends BaseResponse {
  collectionId: CollectionId;
  /** The name that the portal shows, which stays the same when the shared folder is renamed. */
  name: string;
  canEdit: boolean;
  studentsAllowed: boolean;

  constructor(response: unknown) {
    super(response);
    this.collectionId = this.getResponseProperty("CollectionId");
    this.name = this.getResponseProperty("Name");
    this.canEdit = this.getResponseProperty("CanEdit") ?? false;
    this.studentsAllowed = this.getResponseProperty("StudentsAllowed") ?? false;
  }
}

/** @property name In readable form. The person has to know that the customer portal will see it. */
export type ShowSharedFolderRequest = { name: string; canEdit: boolean; studentsAllowed: boolean };

/** Where the owners and admins of a business choose which shared folders the customer portal can see. */
@Injectable({ providedIn: "root" })
export class PartnerSharedFoldersClient {
  private readonly apiService = inject(ApiService);

  /** Null when the business is not managed in the customer portal, or the person is not an owner or admin. */
  async getAll(organizationId: OrganizationId): Promise<PartnerSharedFolderResponse[] | null> {
    try {
      const response = await this.apiService.send("GET", path(organizationId), null, true, true);
      return response.map((folder: unknown) => new PartnerSharedFolderResponse(folder));
    } catch (error) {
      if (error instanceof ErrorResponse && error.statusCode === 404) {
        return null;
      }
      throw error;
    }
  }

  /** Whether the customer portal manages this business. Only its owners and admins can ask. */
  async usesCustomerPortal(organizationId: OrganizationId): Promise<boolean> {
    return (await this.getAll(organizationId)) != null;
  }

  async show(
    organizationId: OrganizationId,
    collectionId: CollectionId,
    request: ShowSharedFolderRequest,
  ): Promise<void> {
    const url = `${path(organizationId)}/${collectionId}`;
    await this.apiService.send("PUT", url, request, true, true);
  }

  async hide(organizationId: OrganizationId, collectionId: CollectionId): Promise<void> {
    const url = `${path(organizationId)}/${collectionId}`;
    await this.apiService.send("DELETE", url, null, true, false);
  }
}

const path = (organizationId: OrganizationId) =>
  `/organizations/${organizationId}/portal-shared-vaults`;
