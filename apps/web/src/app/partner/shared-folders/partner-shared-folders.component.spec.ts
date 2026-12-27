import { NO_ERRORS_SCHEMA } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute } from "@angular/router";
import { mock, MockProxy } from "jest-mock-extended";
import { of } from "rxjs";

import { CollectionAdminService } from "@bitwarden/admin-console/common";
import { ApiService } from "@bitwarden/common/abstractions/api.service";
import {
  CollectionAdminView,
  CollectionTypes,
} from "@bitwarden/common/admin-console/models/collections";
import { AccountService } from "@bitwarden/common/auth/abstractions/account.service";
import { ErrorResponse } from "@bitwarden/common/models/response/error.response";
import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { LogService } from "@bitwarden/common/platform/abstractions/log.service";
import { ValidationService } from "@bitwarden/common/platform/abstractions/validation.service";
import { mockAccountServiceWith } from "@bitwarden/common/spec";
import { UserId } from "@bitwarden/common/types/guid";
import { DialogRef, DialogService, ToastService } from "@bitwarden/components";

import { HeaderModule } from "../../layouts/header/header.module";

import { PartnerSharedFoldersComponent } from "./partner-shared-folders.component";
import { SharedFolderDialogComponent } from "./shared-folder-dialog.component";

const i18nService = {
  t: (key: string, ...args: unknown[]) => [key, ...args.filter((a) => a != null)].join(" "),
};

const folder = (id: string, name: string, type: number = CollectionTypes.SharedCollection) =>
  ({ id, name, type }) as CollectionAdminView;
const url = "/organizations/org-1/portal-shared-vaults";

describe("PartnerSharedFoldersComponent", () => {
  let api: MockProxy<ApiService>;
  let dialogService: MockProxy<DialogService>;
  let fixture: ComponentFixture<PartnerSharedFoldersComponent>;

  const root = () => fixture.nativeElement as HTMLElement;
  const rows = () => [...root().querySelectorAll("tbody tr")].map((r) => r.textContent ?? "");
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const press = async (label: string) => {
    root().querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
    await settle();
  };

  async function open() {
    const collectionAdminService = mock<CollectionAdminService>();
    collectionAdminService.collectionAdminViews$.mockReturnValue(
      of([
        folder("2", "Sales"),
        folder("1", "Marketing"),
        folder("3", "My items", CollectionTypes.DefaultUserCollection),
      ]),
    );
    TestBed.configureTestingModule({
      imports: [PartnerSharedFoldersComponent],
      providers: [
        { provide: AccountService, useValue: mockAccountServiceWith("user-1" as UserId) },
        { provide: ActivatedRoute, useValue: { params: of({ organizationId: "org-1" }) } },
        { provide: ApiService, useValue: api },
        { provide: CollectionAdminService, useValue: collectionAdminService },
        { provide: DialogService, useValue: dialogService },
        { provide: I18nService, useValue: i18nService },
        { provide: LogService, useValue: mock<LogService>() },
        { provide: ToastService, useValue: mock<ToastService>() },
        { provide: ValidationService, useValue: mock<ValidationService>() },
      ],
    }).overrideComponent(PartnerSharedFoldersComponent, {
      remove: { imports: [HeaderModule] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    fixture = TestBed.createComponent(PartnerSharedFoldersComponent);
    await settle();
  }

  beforeEach(() => {
    dialogService = mock<DialogService>();
    api = mock<ApiService>();
    api.send.mockResolvedValue([
      { collectionId: "2", name: "Old sales", canEdit: true, studentsAllowed: false },
    ]);
  });

  afterEach(() => jest.restoreAllMocks());

  it("lists shared folders only, with what the portal can do", async () => {
    await open();

    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toContain("Marketing");
    expect(rows()[0]).toContain("portalSharedFolderHidden");
    expect(rows()[1]).toContain("portalSharedFolderEdit");
    expect(rows()[1]).toContain("portalSharedFolderOldName Old sales");
  });

  it("sends no name until the person has agreed in the dialog", async () => {
    const dialog = { closed: of(undefined) } as DialogRef<boolean>;
    const openDialog = jest.spyOn(SharedFolderDialogComponent, "open").mockReturnValue(dialog);
    await open();

    await press("showSharedFolderLabel Marketing");

    expect(openDialog.mock.calls[0][1]).toMatchObject({ collectionId: "1", name: "Marketing" });
    expect(api.send.mock.calls.every(([method]) => method === "GET")).toBe(true);
  });

  it("sends a new name and keeps the other choices", async () => {
    await open();

    const buttons = [...root().querySelectorAll("button")];
    buttons.find((b) => b.textContent?.includes("sendNewName"))!.click();
    await settle();

    const body = { name: "Sales", canEdit: true, studentsAllowed: false };
    expect(api.send).toHaveBeenCalledWith("PUT", `${url}/2`, body, true, true);
  });

  it.each([true, false])("hides a shared folder only when confirmed: %s", async (confirmed) => {
    dialogService.openSimpleDialog.mockResolvedValue(confirmed);
    await open();

    await press("hideSharedFolderLabel Sales");

    const deletes = api.send.mock.calls.filter(([method]) => method === "DELETE");
    expect(deletes.map(([, path]) => path)).toEqual(confirmed ? [`${url}/2`] : []);
  });

  it("explains that the portal does not manage the business", async () => {
    api.send.mockRejectedValue(new ErrorResponse({ message: "No" }, 404));

    await open();

    expect(root().textContent).toContain("portalNotUsed");
  });
});
