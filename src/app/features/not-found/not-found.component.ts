import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [RouterLink],
  selector: 'app-not-found',
  template: `
    <section class="not-found" aria-labelledby="not-found-title">
      <p class="code">404</p>
      <h2 id="not-found-title">No encontramos esa página</h2>
      <p>La ruta solicitada no existe. Puedes volver al resumen de la agencia.</p>
      <a routerLink="/dashboard">Volver al resumen</a>
    </section>
  `,
  styles: `
    .not-found { background: #fff; border: 1px solid #e8eeea; border-radius: 14px; margin: 8vh auto; max-width: 520px; padding: 48px 24px; text-align: center; }
    .code { color: #5e9a76; font-family: 'Manrope', sans-serif; font-size: 46px; font-weight: 800; letter-spacing: -2px; margin: 0; }
    h2 { color: #18332e; font-family: 'Manrope', sans-serif; font-size: 20px; margin: 8px 0; }
    section > p:not(.code) { color: #75837d; font-size: 12px; line-height: 1.6; margin: 0 0 20px; }
    a { background: #28684b; border-radius: 7px; color: #fff; display: inline-block; font-size: 11px; padding: 10px 14px; text-decoration: none; }
  `,
})
export class NotFoundComponent {}
