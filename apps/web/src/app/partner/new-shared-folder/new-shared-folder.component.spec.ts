import { NO_ERRORS_SCHEMA } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap } from "@angular/router";
import { mock, MockProxy } from "jest-mock-extended";
import { of } from "rxjs";

import { CollectionAdminService } from "@bitwarden/admin-console/common";
import { OrganizationService } from "@bitwarden/common/admin-console/abstractions/organization/organization.service.abstraction";
import {
  CollectionAdminView,
  CollectionDetailsResponse,
  CollectionTypes,
} from "@bitwarden/common/admin-console/models/collections";
import { Organization } from "@bitwarden/common/admin-console/models/domain/organization";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import { PlatformUtilsService } from "@bitwarden/common/platform/abstractions/platform-utils.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { mockAccountServiceWith } from "@bitwarden/common/spec";
import { UserId } from "@bitwarden/common/types/guid";

import { HeaderModule } from "../../layouts/header/header.module";

import { NewSharedFolderComponent } from "./new-shared-folder.component";
import { readSharedFolderRequest } from "./shared-folder-request";

const link = {
  name: "Acme Ltd",
  externalId: "crm-12",
  parent: "Customers",
  returnTo: "https://crm.example.com/done?state=abc",
};
const access = (id: string, manage: boolean) => ({
  id,
  readOnly: false,
  hidePasswords: false,
  manage,
});
const folder = (id: string, name: string, values = {}) =>
  ({
    id,
    name,
    type: CollectionTypes.SharedCollection,
    groups: [],
    users: [],
    ...values,
  }) as unknown as CollectionAdminView;

describe("readSharedFolderRequest", () => {
  const read = (values: object) =>
    readSharedFolderRequest(
      convertToParamMap({ ...link, ...values }),
      "https://vault.example.com/#/organizations",
    );

  it("reads a link from the vault's own domain", () => {
    expect(read({})).toMatchObject({ name: "Acme Ltd", externalId: "crm-12", parent: "Customers" });
  });

  it("does not let a name reach into another shared folder", () => {
    expect(read({ name: "Smith / Jones" })?.name).toBe("Smith-Jones");
  });

  it.each([
    { name: " " },
    { externalId: "" },
    { externalId: "a b" },
    { returnTo: "" },
    { returnTo: "/done" },
    { returnTo: "http://crm.example.com/done" },
    { returnTo: "https://example.com.evil.test/done" },
    { returnTo: "https://vault.example.com@evil.test/done" },
    { returnTo: "javascript:alert(1)//example.com" },
  ])("refuses %j", (values) => {
    expect(read(values)).toBeNull();
  });

  it("does not treat a shared ending such as co.uk as the vault's own domain", () => {
    const params = convertToParamMap({ ...link, returnTo: "https://evil.co.uk/done" });
    expect(readSharedFolderRequest(params, "https://vault.co.uk/")).toBeNull();
  });
});

describe("NewSharedFolderComponent", () => {
  let collectionAdminService: MockProxy<CollectionAdminService>;
  let platformUtilsService: MockProxy<PlatformUtilsService>;
  let fixture: ComponentFixture<NewSharedFolderComponent>;

  const root = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const press = async () => {
    root().querySelector("button")!.click();
    await settle();
  };
  const created = () => collectionAdminService.create.mock.calls[0][0];

  async function open(folders: CollectionAdminView[], values = {}) {
    collectionAdminService.collectionAdminViews$.mockReturnValue(of(folders));
    const organizationService = mock<OrganizationService>();
    organizationService.organizations$.mockReturnValue(
      of([{ id: "org-1", organizationUserId: "me" } as Organization]),
    );
    TestBed.configureTestingModule({
      imports: [NewSharedFolderComponent],
      providers: [
        { provide: AccountService, useValue: mockAccountServiceWith("user-1" as UserId) },
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ organizationId: "org-1" }),
            queryParamMap: of(
              // The tests' own address is on localhost.
              convertToParamMap({
                ...link,
                returnTo: "https://localhost/done?state=abc",
                ...values,
              }),
            ),
          },
        },
        { provide: CollectionAdminService, useValue: collectionAdminService },
        {
          provide: I18nService,
          useValue: { t: (...args: unknown[]) => args.filter((a) => a != null).join(" ") },
        },
        { provide: LogService, useValue: mock<LogService>() },
        { provide: OrganizationService, useValue: organizationService },
        { provide: PlatformUtilsService, useValue: platformUtilsService },
        { provide: ValidationService, useValue: mock<ValidationService>() },
      ],
    }).overrideComponent(NewSharedFolderComponent, {
      remove: { imports: [HeaderModule] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    fixture = TestBed.createComponent(NewSharedFolderComponent);
    await settle();
  }

  beforeEach(() => {
    platformUtilsService = mock<PlatformUtilsService>();
    collectionAdminService = mock<CollectionAdminService>();
    collectionAdminService.create.mockResolvedValue({ id: "new" } as CollectionDetailsResponse);
  });

  it("makes nothing until the person agrees", async () => {
    await open([]);

    expect(root().textContent).toContain("Acme Ltd");
    expect(collectionAdminService.create).not.toHaveBeenCalled();
    expect(platformUtilsService.launchUri).not.toHaveBeenCalled();
  });

  it("puts it in the parent, with the parent's access, and goes back with its ID", async () => {
    const groups = [access("team", true)];
    const users = [access("sam", false)];
    await open([folder("1", "Customers", { groups, users })]);
    await press();

    expect(created()).toMatchObject({
      name: "Customers/Acme Ltd",
      externalId: "crm-12",
      organizationId: "org-1",
      groups,
      users,
    });
    expect(platformUtilsService.launchUri).toHaveBeenCalledWith(
      "https://localhost/done?state=abc&folder=new",
      { sameWindow: true },
    );
  });

  it("lets the person manage it when nobody else could", async () => {
    await open([folder("1", "Customers", { users: [access("me", false), access("sam", false)] })]);
    await press();

    expect(created().users).toEqual([
      access("sam", false),
      expect.objectContaining(access("me", true)),
    ]);
  });

  it("is only for the person who made it when there is no parent", async () => {
    await open([folder("1", "Sales")]);
    expect(root().textContent).toContain("newSharedFolderNoParent Customers");
    await press();

    expect(created().name).toBe("Acme Ltd");
    expect(created().users).toEqual([expect.objectContaining(access("me", true))]);
  });

  it("uses the one that is already there, even if it has been renamed", async () => {
    await open([folder("old", "Customers/Acme Group", { externalId: "crm-12" })]);
    await press();

    expect(collectionAdminService.create).not.toHaveBeenCalled();
    expect(platformUtilsService.launchUri).toHaveBeenCalledWith(
      "https://localhost/done?state=abc&folder=old",
      { sameWindow: true },
    );
  });

  it("does not make a second one if somebody else was quicker", async () => {
    await open([]);
    collectionAdminService.collectionAdminViews$.mockReturnValue(
      of([folder("old", "Acme Ltd", { externalId: "crm-12" })]),
    );
    await press();

    expect(collectionAdminService.create).not.toHaveBeenCalled();
    expect(root().textContent).toContain("newSharedFolderExists Acme Ltd");
  });

  it("does nothing with a link that sends people elsewhere", async () => {
    await open([], { returnTo: "https://evil.test/done" });

    expect(root().textContent).toContain("newSharedFolderBadLink");
    expect(root().querySelector("button")).toBeNull();
  });
});
