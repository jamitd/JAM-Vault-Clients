import { TestBed } from "@angular/core/testing";
import { mock, MockProxy } from "jest-mock-extended";

import { ApiService } from "@bitwarden/common/abstractions/api.service";

import { PartnerLinksClient } from "./partner-links.client";

describe("PartnerLinksClient", () => {
  let apiService: MockProxy<ApiService>;
  let client: PartnerLinksClient;

  beforeEach(() => {
    apiService = mock<ApiService>();
    TestBed.configureTestingModule({ providers: [{ provide: ApiService, useValue: apiService }] });
    client = TestBed.inject(PartnerLinksClient);
  });

  it.each([
    ["/family-vault-claim/details", () => client.getFamilyVaultClaim("t"), { token: "t" }],
    [
      "/family-vault-claim/start",
      () => client.startFamilyVaultClaim("t", "me@example.com"),
      { token: "t", personalEmail: "me@example.com" },
    ],
    ["/family-vault-claim/use-existing", () => client.useFamilyVaultOffer("t"), { token: "t" }],
  ])("reads the family vault claim from %s without signing in", async (path, call, body) => {
    apiService.send.mockResolvedValue({ businessName: "Acme", isFree: true, emailSent: true });

    const result = await call();

    expect(apiService.send).toHaveBeenCalledWith("POST", path, body, false, true);
    expect(result).toMatchObject({ businessName: "Acme", isFree: true, emailSent: true });
  });

  it.each([
    ["/work-email-change/details", () => client.getWorkEmailChange("t")],
    ["/work-email-change/agree", () => client.answerWorkEmailChange("t", "agree")],
    ["/work-email-change/refuse", () => client.answerWorkEmailChange("t", "refuse")],
  ])("reads the work email change from %s without signing in", async (path, call) => {
    const change = { businessName: "Acme", currentEmail: "a@acme.test", newEmail: "b@acme.test" };
    apiService.send.mockResolvedValue(change);

    const result = await call();

    expect(apiService.send).toHaveBeenCalledWith("POST", path, { token: "t" }, false, true);
    expect(result).toMatchObject(change);
  });
});
