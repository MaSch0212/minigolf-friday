import { provideZoneChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";

import { appConfig } from "./app/app.config";

import("./app/components/app/app.component").then(({ AppComponent }) =>
  bootstrapApplication(AppComponent, {
    ...appConfig,
    providers: [provideZoneChangeDetection(), ...appConfig.providers],
  }).catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
  }),
);
