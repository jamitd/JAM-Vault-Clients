import { ComponentFixture, TestBed } from "@angular/core/testing";
import { mock, MockProxy } from "jest-mock-extended";

import { OrgDomainApiServiceAbstraction } from "@bitwarden/common/admin-console/abstractions/organization-domain/org-domain-api.service.abstraction";
import { OrganizationDomainResponse } from "@bitwarden/common/admin-console/abstractions/organization-domain/responses/organization-domain.response";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { OrganizationId } from "@bitwarden/common/types/guid";
import { DialogService, ToastService } from "@bitwarden/components";

import { PartnerSharedFoldersClient } from "../../../../partner/shared-folders/partner-shared-folders.client";

import { VerifiedDomainsComponent } from "./verified-domains.component";

describe("VerifiedDomainsComponent", () => {
  const organizationId = "org-1" as OrganizationId;
  const pending = new OrganizationDomainResponse({
    id: "pending",
    domainName: "pending.example",
    txt: "bw=abc",
  });
  const verified = new OrganizationDomainResponse({
    id: "verified",
    domainName: "verified.example",
    txt: "bw=def",
    verifiedDate: "2026-01-01T00:00:00Z",
  });

  let portal: MockProxy<PartnerSharedFoldersClient>;
  let api: MockProxy<OrgDomainApiServiceAbstraction>;
  let dialogService: MockProxy<DialogService>;
  let toastService: MockProxy<ToastService>;
  let fixture: ComponentFixture<VerifiedDomainsComponent>;

  beforeEach(async () => {
    portal = mock<PartnerSharedFoldersClient>();
    portal.usesCustomerPortal.mockResolvedValue(false);
    api = mock<OrgDomainApiServiceAbstraction>();
    api.getAllByOrgId.mockResolvedValue([pending, verified]);
    dialogService = mock<DialogService>();
    toastService = mock<ToastService>();
    const i18nService = mock<I18nService>();
    i18nService.t.mockImplementation((key) => key);

    TestBed.configureTestingModule({
      imports: [VerifiedDomainsComponent],
      providers: [
        { provide: OrgDomainApiServiceAbstraction, useValue: api },
        { provide: PartnerSharedFoldersClient, useValue: portal },
        { provide: DialogService, useValue: dialogService },
        { provide: I18nService, useValue: i18nService },
        { provide: PlatformUtilsService, useValue: mock<PlatformUtilsService>() },
        { provide: ToastService, useValue: toastService },
        { provide: ValidationService, useValue: mock<ValidationService>() },
      ],
    });
    fixture = TestBed.createComponent(VerifiedDomainsComponent);
    fixture.componentRef.setInput("organizationId", organizationId);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  const query = (id: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(`#${id}`);

  it("shows the TXT record and the Verify button only until a domain is verified", () => {
    expect(query("verified-domains_input_txt-pending")?.value).toBe("bw=abc");
    expect(query("verified-domains_button_verify-pending")).not.toBeNull();
    expect(query("verified-domains_input_txt-verified")).toBeNull();
    expect(query("verified-domains_button_verify-verified")).toBeNull();
  });

  it("lets a business that the customer portal manages only look", async () => {
    expect(query("verified-domains_button_add")).not.toBeNull();
    expect(query("verified-domains_button_remove-verified")).not.toBeNull();

    portal.usesCustomerPortal.mockResolvedValue(true);
    fixture.componentRef.setInput("organizationId", "org-2");
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(query("verified-domains_button_add")).toBeNull();
    expect(query("verified-domains_button_remove-verified")).toBeNull();
    expect(query("verified-domains_input_txt-pending")).not.toBeNull();
  });

  it("adds a domain in lower case", async () => {
    fixture.componentInstance["formGroup"].setValue({ domainName: " New.Example " });

    await fixture.componentInstance["add"]();

    expect(api.post).toHaveBeenCalledWith(organizationId, { domainName: "new.example" });
    expect(api.getAllByOrgId).toHaveBeenCalledTimes(2);
  });

  it.each([
    { result: verified, variant: "success" },
    { result: pending, variant: "error" },
  ])("says whether the domain was verified ($variant)", async ({ result, variant }) => {
    api.verify.mockResolvedValue(result);

    await fixture.componentInstance["verify"](pending)();

    expect(api.verify).toHaveBeenCalledWith(organizationId, "pending");
    expect(toastService.showToast).toHaveBeenCalledWith(expect.objectContaining({ variant }));
  });

  it.each([true, false])("removes a domain only when confirmed (%s)", async (confirmed) => {
    dialogService.openSimpleDialog.mockResolvedValue(confirmed);

    await fixture.componentInstance["remove"](verified)();

    expect(api.delete).toHaveBeenCalledTimes(confirmed ? 1 : 0);
  });
});
