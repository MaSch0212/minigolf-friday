import { provideExperimentalZonelessChangeDetection } from "@angular/core";
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";

import { AuthInterceptor } from "./auth.interceptor";
import { AuthService } from "./auth.service";
import { settle } from "../../testing/state";

describe("AuthInterceptor", () => {
  function setup() {
    const auth = {
      ensureTokenNotExpired: jest.fn(async () => {}),
      token: () => ({ token: "jwt" }),
    };
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, multi: true, useClass: AuthInterceptor },
        { provide: AuthService, useValue: auth },
      ],
    });
    return {
      auth,
      http: TestBed.inject(HttpClient),
      backend: TestBed.inject(HttpTestingController),
    };
  }

  it("adds the bearer token", async () => {
    const { http, backend, auth } = setup();

    http.get("/api/events").subscribe();
    await settle();

    expect(auth.ensureTokenNotExpired).toHaveBeenCalled();
    expect(backend.expectOne("/api/events").request.headers.get("Authorization")).toBe(
      "Bearer jwt",
    );
  });

  it("leaves the token endpoint alone", () => {
    const { http, backend } = setup();

    http.post("/api/auth/token", {}).subscribe();

    expect(backend.expectOne("/api/auth/token").request.headers.has("Authorization")).toBe(false);
  });
});
