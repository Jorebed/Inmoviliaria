import { Component, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LegacyApiService } from '../../core/services/legacy-api.service';
import { Property, PropertyType, VisitStatus } from '../../core/models/domain.models';

interface ChartEntry {
  label: string;
  count: number;
  width: number;
}

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  readonly service = inject(LegacyApiService);
  readonly properties = this.service.properties;
  readonly visits = this.service.visits;
  readonly availableCount = computed(() => this.properties().filter((item) => item.status === 'disponible').length);
  readonly saleCount = computed(
    () => this.properties().filter((item) => item.mode === 'venta' || item.mode === 'ambas').length,
  );
  readonly rentCount = computed(
    () => this.properties().filter((item) => item.mode === 'alquiler' || item.mode === 'ambas').length,
  );
  readonly cityStats = computed(() => this.groupBy(this.properties(), (item) => item.city));
  readonly typeStats = computed(() => this.groupBy(this.properties(), (item) => this.typeLabel(item.type)));
  readonly visitStats = computed(() => this.groupBy(this.visits(), (item) => this.visitLabel(item.status)));
  readonly recentProperties = computed(() => [...this.properties()].slice(-5).reverse());

  ngOnInit(): void {
    this.service.loadAuthenticatedData().catch(() => undefined);
  }

  typeLabel(type: PropertyType): string {
    return {
      casa: 'Casa',
      departamento: 'Departamento',
      villa: 'Villa',
      'local-comercial': 'Local comercial',
      oficina: 'Oficina',
    }[type];
  }

  private visitLabel(status: VisitStatus): string {
    return { programada: 'Programadas', completada: 'Completadas', cancelada: 'Canceladas' }[status];
  }

  private groupBy<T>(items: T[], keyOf: (item: T) => string): ChartEntry[] {
    const counts = new Map<string, number>();
    for (const item of items) {
      const key = keyOf(item);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const maximum = Math.max(1, ...counts.values());
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, count]) => ({ label, count, width: (count / maximum) * 100 }));
  }
}
