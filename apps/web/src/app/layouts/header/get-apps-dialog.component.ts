import { ChangeDetectionStrategy, Component } from "@angular/core";

import { AppDownloads } from "@bitwarden/common/platform/misc/app-downloads";
import {
  ButtonModule,
  CalloutModule,
  DialogModule,
  DialogService,
  LinkModule,
  TypographyModule,
} from "@bitwarden/components";
import { I18nPipe } from "@bitwarden/ui-common";

type App = {
  nameKey: string;
  /** Empty when the app is not available yet. */
  downloads: { label: string; url: string }[];
};

@Component({
  selector: "app-get-apps-dialog",
  templateUrl: "./get-apps-dialog.component.html",
  imports: [ButtonModule, CalloutModule, DialogModule, I18nPipe, LinkModule, TypographyModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GetAppsDialogComponent {
  protected readonly apps: App[] = [
    { nameKey: "getAppsWindows", downloads: [{ label: "Windows", url: AppDownloads.Windows }] },
    {
      nameKey: "getAppsLinux",
      downloads: [
        { label: ".deb", url: AppDownloads.LinuxDeb },
        { label: ".rpm", url: AppDownloads.LinuxRpm },
        { label: "AppImage", url: AppDownloads.LinuxAppImage },
      ],
    },
    {
      nameKey: "getAppsCommandLine",
      downloads: [
        { label: "Windows", url: AppDownloads.CommandLineWindows },
        { label: "Linux", url: AppDownloads.CommandLineLinux },
      ],
    },
    { nameKey: "getAppsBrowserExtension", downloads: [] },
    { nameKey: "getAppsAndroid", downloads: [{ label: "Android", url: AppDownloads.Android }] },
    { nameKey: "getAppsIphone", downloads: [] },
    { nameKey: "getAppsMac", downloads: [] },
  ];

  static open(dialogService: DialogService) {
    return dialogService.open(GetAppsDialogComponent);
  }
}
