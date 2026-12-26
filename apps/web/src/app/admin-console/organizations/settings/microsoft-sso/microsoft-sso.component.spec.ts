import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, provideRouter } from "@angular/router";
import { mock, MockProxy } from "jest-mock-extended";
import { of } from "rxjs";

import { OrganizationService } from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import { Organization } from "@bitwarden/common/admin-console/models/domain/organization";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { OrganizationId } from "@bitwarden/common/types/guid";
import { ToastService } from "@bitwarden/components";

import { HeaderModule } from "../../../../layouts/header/header.module";

import { MicrosoftSsoApiService } from "./microsoft-sso-api.service";
import { MicrosoftSsoComponent } from "./microsoft-sso.component";
import { MicrosoftSsoResponse } from "./microsoft-sso.response";
import { VerifiedDomainsComponent } from "./verified-domains.component";

@Component({
  selector: "app-header",
  template: "",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class StubHeaderComponent {}

@Component({
  selector: "app-verified-domains",
  template: "",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class StubVerifiedDomainsComponent {
  readonly organizationId = input<OrganizationId>();
}

describe("MicrosoftSsoComponent", () => {
  const organizationId = "org-1" as OrganizationId;
  const tenantId = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed";
  const serverSettings = {
    available: true,
    enabled: false,
    tenantId: null as string | null,
    identifier: null as string | null,
    clientId: "client-1",
    approvedUrl: "https://vault.example.com/identity/sso/Approved",
  };

  let api: MockProxy<MicrosoftSsoApiService>;
  let toastService: MockProxy<ToastService>;
  let fixture: ComponentFixture<MicrosoftSsoComponent>;

  async function create(settings: Partial<typeof serverSettings> = {}, isOwner = true) {
    api.get.mockResolvedValue(new MicrosoftSsoResponse({ ...serverSettings, ...settings }));
    const organizationService = mock<OrganizationService>();
    organizationService.organizations$.mockReturnValue(
      of([{ id: organizationId, isOwner } as Organization]),
    );
    const i18nService = mock<I18nService>();
    i18nService.t.mockImplementation((key) => key);

    TestBed.configureTestingModule({
      imports: [MicrosoftSsoComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { params: of({ organizationId }) } },
        { provide: AccountService, useValue: { activeAccount$: of({ id: "user-1" }) } },
        { provide: I18nService, useValue: i18nService },
        { provide: MicrosoftSsoApiService, useValue: api },
        { provide: OrganizationService, useValue: organizationService },
        { provide: ToastService, useValue: toastService },
        { provide: ValidationService, useValue: mock<ValidationService>() },
      ],
    }).overrideComponent(MicrosoftSsoComponent, {
      remove: { imports: [HeaderModule, VerifiedDomainsComponent] },
      add: { imports: [StubHeaderComponent, StubVerifiedDomainsComponent] },
    });

    fixture = TestBed.createComponent(MicrosoftSsoComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const query = <T extends HTMLElement>(id: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(`#${id}`);

  function enterTenantId(value: string) {
    fixture.componentInstance["formGroup"].controls.tenantId.setValue(value);
    fixture.detectChanges();
  }

  beforeEach(() => {
    api = mock<MicrosoftSsoApiService>();
    toastService = mock<ToastService>();
  });

  it("links to the approval page of the tenant that was entered", async () => {
    await create();
    expect(query("microsoft-sso_link_approve")).toBeNull();

    enterTenantId(` ${tenantId} `);

    expect(query<HTMLAnchorElement>("microsoft-sso_link_approve")?.href).toBe(
      `https://login.microsoftonline.com/${tenantId}/adminconsent?client_id=client-1` +
        "&redirect_uri=https%3A%2F%2Fvault.example.com%2Fidentity%2Fsso%2FApproved",
    );
  });

  it.each(["contoso.com", `${tenantId}/../evil`, `${tenantId}?x=`])(
    "refuses %s as a tenant ID",
    async (value) => {
      await create();
      enterTenantId(value);

      await fixture.componentInstance["submit"]();

      expect(query("microsoft-sso_link_approve")).toBeNull();
      expect(api.update).not.toHaveBeenCalled();
    },
  );

  it("saves the settings and shows what the server returns", async () => {
    await create();
    api.update.mockResolvedValue(
      new MicrosoftSsoResponse({
        ...serverSettings,
        enabled: true,
        tenantId,
        identifier: "example.com",
      }),
    );
    enterTenantId(` ${tenantId} `);
    fixture.componentInstance["formGroup"].controls.enabled.setValue(true);

    await fixture.componentInstance["submit"]();
    fixture.detectChanges();

    expect(api.update).toHaveBeenCalledWith(organizationId, { enabled: true, tenantId });
    expect(query<HTMLInputElement>("microsoft-sso_input_identifier")?.value).toBe("example.com");
    expect(toastService.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: "success" }),
    );
  });

  it.each([
    { reason: "someone who is not an owner", settings: {}, isOwner: false },
    { reason: "a server without Microsoft", settings: { available: false }, isOwner: true },
  ])("is read-only for $reason", async ({ settings, isOwner }) => {
    await create(settings, isOwner);

    expect(fixture.componentInstance["formGroup"].disabled).toBe(true);
    expect(query("microsoft-sso_button_save")).toBeNull();
  });
});
