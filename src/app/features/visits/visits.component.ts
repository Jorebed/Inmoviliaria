import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Client, Visit, VisitStatus } from '../../core/models/domain.models';
import { apiErrorMessage, LegacyApiService } from '../../core/services/legacy-api.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  selector: 'app-visits',
  templateUrl: './visits.component.html',
  styleUrl: './visits.component.scss',
})
export class VisitsComponent implements OnInit {
  readonly service = inject(LegacyApiService);
  readonly visits = this.service.visits;
  readonly properties = this.service.properties;
  readonly clients = this.service.clients;

  propertyFilter = '';
  clientFilter = '';
  statusFilter = '';
  showClientForm = false;
  editingId = '';
  message = '';
  error = '';
  visitForm = this.emptyVisitForm();
  clientForm = this.emptyClientForm();

  ngOnInit(): void {
    this.service.loadAuthenticatedData().catch((error: unknown) => {
      this.error = apiErrorMessage(error, 'No se pudieron cargar las visitas.');
    });
  }

  get filteredVisits(): Visit[] {
    return [...this.visits()]
      .filter(
        (visit) =>
          (!this.propertyFilter || visit.propertyId === this.propertyFilter) &&
          (!this.clientFilter || visit.clientId === this.clientFilter) &&
          (!this.statusFilter || visit.status === this.statusFilter),
      )
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }

  getProperty(id: string) {
    return this.properties().find((property) => property.id === id);
  }

  getClient(id: string) {
    return this.clients().find((client) => client.id === id);
  }

  async saveVisit(): Promise<void> {
    this.clearMessages();
    try {
      const updating = Boolean(this.editingId);
      await this.service.saveVisit({
        ...(this.editingId ? { id: this.editingId } : {}),
        propertyId: this.visitForm.propertyId,
        clientId: this.visitForm.clientId,
        date: this.visitForm.date,
        time: this.visitForm.time,
        status: this.visitForm.status,
        comment: this.visitForm.comment.trim(),
      });
      this.message = updating ? 'Visita reprogramada correctamente.' : 'Visita programada correctamente.';
      this.resetVisitForm();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo guardar la visita.';
    }
  }

  editVisit(visit: Visit): void {
    this.clearMessages();
    this.editingId = visit.id;
    this.visitForm = {
      propertyId: visit.propertyId,
      clientId: visit.clientId,
      date: visit.date,
      time: visit.time,
      status: visit.status,
      comment: visit.comment,
    };
  }

  async cancelVisit(visit: Visit): Promise<void> {
    if (!window.confirm('¿Cancelar esta visita programada?')) return;
    this.clearMessages();
    try {
      await this.service.saveVisit({ ...visit, status: 'cancelada' });
      this.message = 'La visita fue cancelada.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo cancelar la visita.';
    }
  }

  async completeVisit(visit: Visit): Promise<void> {
    this.clearMessages();
    try {
      await this.service.saveVisit({ ...visit, status: 'completada' });
      this.message = 'La visita fue marcada como completada.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo actualizar la visita.';
    }
  }

  async saveClient(): Promise<void> {
    this.clearMessages();
    try {
      const client: Omit<Client, 'id'> = {
        identification: this.clientForm.identification.trim(),
        name: this.clientForm.name.trim(),
        phone: this.clientForm.phone.trim(),
        email: this.clientForm.email.trim(),
      };
      const saved = await this.service.saveClient(client);
      this.visitForm.clientId = saved.id;
      this.message = 'Cliente creado y seleccionado para la visita.';
      this.clientForm = this.emptyClientForm();
      this.showClientForm = false;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo guardar el cliente.';
    }
  }

  clearFilters(): void {
    this.propertyFilter = '';
    this.clientFilter = '';
    this.statusFilter = '';
  }

  propertyLabel(id: string): string {
    const property = this.getProperty(id);
    return property ? `${property.reference} · ${property.city}` : 'Inmueble no disponible';
  }

  statusLabel(status: VisitStatus): string {
    return { programada: 'Programada', completada: 'Completada', cancelada: 'Cancelada' }[status];
  }

  private emptyVisitForm() {
    return {
      propertyId: '',
      clientId: '',
      date: this.localDate(),
      time: '09:00',
      status: 'programada' as VisitStatus,
      comment: '',
    };
  }

  private emptyClientForm(): Omit<Client, 'id'> {
    return { identification: '', name: '', phone: '', email: '' };
  }

  private resetVisitForm(): void {
    this.editingId = '';
    this.visitForm = this.emptyVisitForm();
  }

  private localDate(): string {
    const now = new Date();
    now.setDate(now.getDate() + 1);
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 10);
  }

  private clearMessages(): void {
    this.error = '';
    this.message = '';
  }
}
