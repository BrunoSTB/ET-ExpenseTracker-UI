import { HttpErrorResponse, HttpInterceptorFn, HttpStatusCode } from "@angular/common/http";
import { inject } from "@angular/core";
import { Router } from "@angular/router";
import { catchError, throwError } from "rxjs";
import { environment } from "../../environments/environment";
import { SessionService } from "../services/session.service";

const LOGIN_URL = environment.apiUri + "User/Login";

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUri)) {
    return next(req);
  }

  const sessionService = inject(SessionService);
  const router = inject(Router);
  const token = sessionService.getToken();

  if (!token) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { Authorization: token } })).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === HttpStatusCode.Unauthorized &&
        req.url !== LOGIN_URL &&
        sessionService.getToken() === token
      ) {
        sessionService.cleanSession();
        router.navigate(["/login"], { state: { sessionExpired: true } });
      }

      return throwError(() => error);
    })
  );
};
