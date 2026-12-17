import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';

import { authInterceptor } from './auth.interceptor';
import { SessionService } from '../services/session.service';
import { environment } from '../../environments/environment';

describe('authInterceptor', () => {
  const apiUrl = environment.apiUri + 'Bill?year=2026';
  const loginUrl = environment.apiUri + 'User/Login';

  let http: HttpClient;
  let httpMock: HttpTestingController;
  let sessionService: SessionService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    sessionService = TestBed.inject(SessionService);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function logIn() {
    sessionService.saveSession({ username: 'bruno', accessToken: 'token-123' });
  }

  function respondUnauthorized(url: string) {
    httpMock.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });
  }

  it('should add the Authorization header to API requests when there is a session', () => {
    logIn();

    http.get(apiUrl).subscribe();

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-123');
    req.flush({});
  });

  it('should not add the Authorization header when there is no session', () => {
    http.get(apiUrl).subscribe();

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('should not add the Authorization header to requests outside the API', () => {
    logIn();

    http.get('/assets/i18n/pt-BR.json').subscribe();
    http.get('https://example.com/api/Bill').subscribe();

    expect(httpMock.expectOne('/assets/i18n/pt-BR.json').request.headers.has('Authorization')).toBeFalse();
    expect(httpMock.expectOne('https://example.com/api/Bill').request.headers.has('Authorization')).toBeFalse();
  });

  it('should clear the session and go to the login when the API answers 401', () => {
    logIn();
    let errorStatus: number | undefined;

    http.get(apiUrl).subscribe({ error: (error) => (errorStatus = error.status) });
    respondUnauthorized(apiUrl);

    expect(sessionService.isLoggedIn()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledOnceWith(['/login'], { state: { sessionExpired: true } });
    expect(errorStatus).toBe(401);
  });

  it('should redirect only once when several requests answer 401', () => {
    logIn();

    http.get(apiUrl).subscribe({ error: () => {} });
    http.get(environment.apiUri + 'RecurringBill').subscribe({ error: () => {} });
    respondUnauthorized(apiUrl);
    respondUnauthorized(environment.apiUri + 'RecurringBill');

    expect(router.navigate).toHaveBeenCalledTimes(1);
  });

  it('should keep a new session when a request of the previous one answers 401', () => {
    logIn();
    http.get(apiUrl).subscribe({ error: () => {} });
    sessionService.saveSession({ username: 'bruno', accessToken: 'token-456' });

    respondUnauthorized(apiUrl);

    expect(sessionService.getToken()).toBe('Bearer token-456');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should ignore the 401 of the login itself', () => {
    logIn();

    http.post(loginUrl, {}).subscribe({ error: () => {} });
    respondUnauthorized(loginUrl);

    expect(sessionService.isLoggedIn()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should ignore a 401 when there is no session', () => {
    http.post(loginUrl, {}).subscribe({ error: () => {} });
    respondUnauthorized(loginUrl);

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should keep the session on errors other than 401', () => {
    logIn();

    http.get(apiUrl).subscribe({ error: () => {} });
    httpMock.expectOne(apiUrl).flush(null, { status: 403, statusText: 'Forbidden' });

    expect(sessionService.isLoggedIn()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
