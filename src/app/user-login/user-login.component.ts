import { Component, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../services/session.service';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-user-login',
  standalone: true,
  imports: [FormsModule, TranslocoPipe],
  templateUrl: './user-login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './user-login.component.css'
})
export class UserLoginComponent {
  credentials = {
    username: '',
    password: ''
  }
  errorMessage: string | null = null;
  successMessage: string | null = null;
  sessionExpired = false;

  constructor(private authService: AuthService,
              private sessionService: SessionService,
              private router: Router) {
    const state = this.router.getCurrentNavigation()?.extras.state;

    if (state?.['registered']) {
      this.successMessage = 'Registration completed! You can now log in.';
    }

    this.sessionExpired = state?.['sessionExpired'] === true;
  }

  onSubmit() {
    this.errorMessage = null;
    this.sessionExpired = false;
    this.authService.login(this.credentials)
      .subscribe({
        next: (sessionData) => {
          this.sessionService.saveSession(sessionData);
          this.router.navigate(['/']);
        },
        error: () => {
          this.errorMessage = 'Login failed. Check your username and password.';
        },
      });
  }
}
