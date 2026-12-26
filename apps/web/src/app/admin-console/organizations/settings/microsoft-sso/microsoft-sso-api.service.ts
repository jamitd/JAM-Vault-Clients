import { inject, Injectable } from "@angular/core";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { OrganizationId } from "@bitwarden/common/types/guid";

import { MicrosoftSsoResponse } from "./microsoft-sso.response";

export type MicrosoftSsoRequest = {
  enabled: boolean;
  tenantId: string | null;
};

/** Reads and saves an organization's settings for Sign in with Microsoft. */
@Injectable({ providedIn: "root" })
export class MicrosoftSsoApiService {
  private readonly apiService = inject(ApiService);

  async get(organizationId: OrganizationId): Promise<MicrosoftSsoResponse> {
    const response = await this.apiService.send("GET", this.path(organizationId), null, true, true);
    return new MicrosoftSsoResponse(response);
  }

  /** Only owners may do this. */
  async update(
    organizationId: OrganizationId,
    request: MicrosoftSsoRequest,
  ): Promise<MicrosoftSsoResponse> {
    const response = await this.apiService.send(
      "PUT",
      this.path(organizationId),
      request,
      true,
      true,
    );
    return new MicrosoftSsoResponse(response);
  }

  private path(organizationId: OrganizationId) {
    return `/organizations/${organizationId}/microsoft-sso`;
  }
}
