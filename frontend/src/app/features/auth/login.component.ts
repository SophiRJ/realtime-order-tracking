import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [FormsModule, CommonModule],
  template: `
    <div class="login-container">
      <div class="login-card">
        <div class="brand">
          <span class="logo">📦</span>
          <h1>Order Tracking</h1>
          <p>Sistema de seguimiento en tiempo real</p>
        </div>

        <form (ngSubmit)="onLogin()" #f="ngForm">
          <div class="field">
            <label>Usuario</label>
            <input type="text" [(ngModel)]="username" name="username" placeholder="admin / viewer" required />
          </div>
          <div class="field">
            <label>Contraseña</label>
            <input type="password" [(ngModel)]="password" name="password" placeholder="••••••••" required />
          </div>

          <div class="error" *ngIf="error">{{ error }}</div>

          <button type="submit" [disabled]="loading">
            {{ loading ? 'Entrando...' : 'Iniciar sesión' }}
          </button>
        </form>

        <div class="hint">
          <small>Demo: <code>admin / admin123</code> · <code>viewer / viewer123</code></small>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-container {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #1e3a5f 0%, #0f172a 100%);
    }
    .login-card {
      background: white; border-radius: 16px; padding: 40px;
      width: 360px; box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .brand { text-align: center; margin-bottom: 32px; }
    .logo { font-size: 48px; }
    h1 { margin: 8px 0 4px; color: #1e3a5f; font-size: 1.5rem; }
    p { color: #64748b; font-size: 0.85rem; margin: 0; }
    .field { margin-bottom: 16px; }
    label { display: block; font-size: 0.85rem; font-weight: 600; color: #374151; margin-bottom: 6px; }
    input {
      width: 100%; box-sizing: border-box; padding: 10px 14px;
      border: 1.5px solid #e2e8f0; border-radius: 8px; font-size: 0.95rem;
      transition: border-color .2s;
    }
    input:focus { outline: none; border-color: #3b82f6; }
    button {
      width: 100%; padding: 12px; background: #1e3a5f; color: white;
      border: none; border-radius: 8px; font-size: 1rem; font-weight: 600;
      cursor: pointer; margin-top: 8px; transition: background .2s;
    }
    button:hover:not(:disabled) { background: #2d5a8f; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .error { color: #ef4444; font-size: 0.85rem; margin-bottom: 8px; }
    .hint { text-align: center; margin-top: 20px; color: #94a3b8; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; }
  `]
})
export class LoginComponent {
  username = '';
  password = '';
  loading = false;
  error = '';

  constructor(private auth: AuthService, private router: Router) {}

  onLogin() {
    this.loading = true;
    this.error = '';
    this.auth.login(this.username, this.password).subscribe({
      next: user => {
        this.auth.setUser(user);
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        this.error = 'Credenciales incorrectas';
        this.loading = false;
      }
    });
  }
}
