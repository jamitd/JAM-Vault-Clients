import { TestBed } from "@angular/core/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { mock } from "jest-mock-extended";

import { I18nService } from "@bitwarden/common/platform/abstractions/i18n.service";
import { DIALOG_DATA, DialogRef } from "@bitwarden/components";

import { PartnerSharedFoldersClient } from "./partner-shared-folders.client";
import { SharedFolderDialogComponent } from "./shared-folder-dialog.component";

describe("SharedFolderDialogComponent", () => {
  it("lets people only view, and leaves students out, unless that is chosen", async () => {
    const client = mock<PartnerSharedFoldersClient>();
    const dialogRef = mock<DialogRef>();
    TestBed.configureTestingModule({
      imports: [SharedFolderDialogComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: DIALOG_DATA,
          useValue: { organizationId: "org-1", collectionId: "1", name: "Marketing" },
        },
        { provide: DialogRef, useValue: dialogRef },
        { provide: I18nService, useValue: { t: (key: string) => key } },
        { provide: PartnerSharedFoldersClient, useValue: client },
      ],
    });
    const fixture = TestBed.createComponent(SharedFolderDialogComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain("portalSharedFolderNameWarning");

    await fixture.componentInstance["submit"]();

    const request = { name: "Marketing", canEdit: false, studentsAllowed: false };
    expect(client.show).toHaveBeenCalledWith("org-1", "1", request);
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });
});
