import { TestBed } from "@angular/core/testing";
import { mock, MockProxy } from "jest-mock-extended";

import { ApiService } from "@bitwarden/common/abstractions/api.service";
import { TwoFactorProviderType } from "@bitwarden/common/auth/enums/two-factor-provider-type";
import { OrganizationId } from "@bitwarden/common/types/guid";

import { PartnerApprovalsClient, PartnerRequestResponse } from "./partner-approvals.client";

describe("PartnerApprovalsClient", () => {
  const id = "org-1" as OrganizationId;
  const request = new PartnerRequestResponse({ id: "r1", version: "v1", change: "closed" });
  let apiService: MockProxy<ApiService>;
  let client: PartnerApprovalsClient;

  beforeEach(() => {
    apiService = mock<ApiService>();
    TestBed.configureTestingModule({ providers: [{ provide: ApiService, useValue: apiService }] });
    client = TestBed.inject(PartnerApprovalsClient);
  });

  it("reads the requests", async () => {
    apiService.send.mockResolvedValue({
      twoFactorProviders: [0],
      requests: [{ id: "r1", version: "v1", change: "left", leavesAt: "2027-03-01T00:00:00Z" }],
    });

    const response = await client.get(id);

    expect(response.twoFactorProviders).toEqual([TwoFactorProviderType.Authenticator]);
    expect(response.requests[0].leavesAt).toEqual(new Date("2027-03-01T00:00:00Z"));
    expect(response.requests[0].newRole).toBeNull();
  });

  it("approves exactly the versions that were shown, with the code", async () => {
    apiService.send.mockResolvedValue({ results: [{ id: "r1", done: true }] });

    const results = await client.approve(id, [request], TwoFactorProviderType.Authenticator, "123");

    expect(apiService.send).toHaveBeenCalledWith(
      "POST",
      "/organizations/org-1/portal-approvals/approve",
      { requests: [{ id: "r1", version: "v1" }], twoFactorProvider: 0, twoFactorToken: "123" },
      true,
      true,
    );
    expect(results[0].done).toBe(true);
  });

  it("refuses without a code", async () => {
    apiService.send.mockResolvedValue({ results: [] });

    await client.refuse(id, [request]);

    expect(apiService.send).toHaveBeenCalledWith(
      "POST",
      "/organizations/org-1/portal-approvals/refuse",
      { requests: [{ id: "r1", version: "v1" }] },
      true,
      true,
    );
  });
});
