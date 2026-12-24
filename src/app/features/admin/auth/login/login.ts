import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../shared/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly showPassword = signal(false);

  model = { email: '', password: '' };

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  async onSubmit(form: NgForm): Promise<void> {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const start = Date.now();
    const MIN_LOADING_MS = 600;

    this.loading.set(true);
    this.error.set(null);

    try {
      await this.auth.signIn(this.model.email, this.model.password);
      this.router.navigate(['/admin/dashboard']);
    } catch (err: any) {
      this.error.set(err?.message ?? 'Erreur de connexion.');
    } finally {
      const elapsed = Date.now() - start;
      if (elapsed < MIN_LOADING_MS) {
        await new Promise(resolve => setTimeout(resolve, MIN_LOADING_MS - elapsed));
      }
      this.loading.set(false);
    }
  }
}