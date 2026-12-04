import { showImpressiveSuccess } from '../../../../core/utils/impressive-alert';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SystemSettingsService } from '../../../../core/services/system-settings.service';
import Swal from 'sweetalert2';


@Component({
  selector: 'app-channel-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; margin-bottom: 1.5rem;">
      <h3 style="margin: 0; font-size: 1.5rem; font-weight: 600;">Source Management</h3>
      <button class="btn btn-primary" (click)="openModal()" style="display: flex; align-items: center; gap: 8px;">
        <i class="bi bi-plus-lg"></i> Add Source
      </button>
    </div>

    <div class="card border-0 shadow-sm mb-4" style="border-radius: 12px;">
      <div class="card-body p-3">
        <div style="display: flex; align-items: center;">
          <div style="width: 300px; position: relative;">
            <i class="bi bi-search" style="position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #64748b;"></i>
            <input type="text" class="form-control" placeholder="Search Source..." [(ngModel)]="searchTerm" style="padding-left: 40px; height: 42px; width: 100%; border: 1px solid #cbd5e1; border-radius: 8px; background-color: #f8fafc; color: #334155; outline: none;">
          </div>
        </div>
      </div>
    </div>

    <div class="ch-table-card mt-0">
      <table class="table">
        <thead>
          <tr>
            <th>Source NAME</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let item of filteredItems">
            <td class="fw-bold">
              {{ item.name }}
              <span *ngIf="item.is_mail == 1 || item.is_mail === true" class="ch-mail-badge ms-2">
                <i class="bi bi-envelope-fill me-1"></i>Bulk Mail
              </span>
            </td>
            <td>
              <button class="btn ch-btn-icon text-primary me-2" (click)="editModal(item)"><i class="bi bi-pencil"></i></button>
              <button class="btn ch-btn-icon text-danger" (click)="deleteItem(item.id)"><i class="bi bi-trash"></i></button>
            </td>
          </tr>
          <tr *ngIf="items.length === 0">
            <td colspan="2" class="text-center text-muted py-4">No Source found. Click "Add Source" to create one.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="ch-modal-overlay" *ngIf="showModal">
      <div class="ch-modal-box">
        <h4 style="margin-top: 0; margin-bottom: 24px; font-weight: 600;">{{ currentItem.id ? 'Edit Source' : 'Add Source' }}</h4>
        
        <div style="margin-bottom: 16px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 500; font-size: 0.9rem;">Source Name</label>
          <input type="text" class="form-control" [(ngModel)]="currentItem.name" placeholder="e.g. Google Ads, Referral" style="width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 8px; background-color: #f8fafc;">
        </div>

        <div style="margin-bottom: 16px;">
          <label class="ch-mail-checkbox-label">
            <input type="checkbox" [(ngModel)]="currentItem.is_mail" style="width: 17px; height: 17px; accent-color: #6366f1; cursor: pointer;">
            <div>
              <div style="font-weight: 600; font-size: 0.9rem; color: #1e293b;">For Bulk Mail Only</div>
              <div style="font-size: 0.78rem; color: #64748b;">Leads imported under this source bypass strict lead validations in Excel Import.</div>
            </div>
          </label>
        </div>
        
        <div style="display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
          <button class="btn btn-light" (click)="closeModal()" style="padding: 10px 20px; border-radius: 8px; background: #f1f5f9; border: none; font-weight: 500;">Cancel</button>
          <button class="btn btn-primary" (click)="saveItem()" [disabled]="saving" style="padding: 10px 20px; border-radius: 8px; font-weight: 500;">
            {{ saving ? 'Saving...' : 'Save Source' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .ch-table-card { background: #fff; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); padding: 24px; }
    .table { width: 100%; margin-bottom: 0; color: #1e293b; border-collapse: collapse; }
    .table th { color: #64748b; font-weight: 600; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; text-align: left; }
    .table td { padding: 16px 12px; vertical-align: middle; border-bottom: 1px solid #f8fafc; }
    .ch-btn-icon { padding: 6px; border-radius: 6px; border: none; background: transparent; transition: all 0.2s; }
    .ch-btn-icon:hover { background: #f1f5f9; }
    .ch-modal-overlay { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(15, 23, 42, 0.4); backdrop-filter: blur(4px); z-index: 9999; display: flex; align-items: center; justify-content: center; }
    .ch-modal-box { background: #fff; border-radius: 16px; padding: 32px; width: 100%; max-width: 500px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1); border: none; }
    .ch-mail-badge { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px; font-size: 0.72rem; font-weight: 600; background: #eef2ff; color: #4f46e5; border: 1px solid #c7d2fe; }
    .ch-mail-checkbox-label { display: flex; align-items: flex-start; gap: 10px; padding: 12px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0; cursor: pointer; }
  `]
})
export class ChannelManagementComponent implements OnInit {
  items: any[] = [];
  currentItem: any = { name: '', is_mail: false };
  showModal: boolean = false;
  searchTerm: string = '';
  saving: boolean = false;

  constructor(private settingsService: SystemSettingsService) {}

  ngOnInit() { this.loadItems(); }

  loadItems() {
    this.settingsService.getChannels().subscribe({
      next: (res: any) => { if (res.success) this.items = res.data; },
      error: (err: any) => { console.error('Failed to load Sources:', err); }
    });
  }

  get filteredItems() {
    if (!this.searchTerm) return this.items;
    const term = this.searchTerm.toLowerCase();
    return this.items.filter(i => i.name.toLowerCase().includes(term));
  }

  openModal() { this.currentItem = { name: '', is_mail: false }; this.showModal = true; }
  editModal(item: any) { this.currentItem = { ...item, is_mail: item.is_mail == 1 || item.is_mail === true }; this.showModal = true; }
  closeModal() { this.showModal = false; this.saving = false; }

  saveItem() { 
    if (!this.currentItem.name || !this.currentItem.name.trim()) {
      Swal.fire('Error', 'Source name is required', 'error');
      return;
    }
    this.saving = true;
    const payload = {
      name: this.currentItem.name.trim(),
      is_mail: this.currentItem.is_mail ? 1 : 0
    };
    if (this.currentItem.id) {
      this.settingsService.updateChannel(this.currentItem.id, payload).subscribe({
        next: (res: any) => {
          this.saving = false;
          if (res.success) {
            showImpressiveSuccess('Source updated');
            this.loadItems();
            this.closeModal();
          }
        },
        error: (err: any) => {
          this.saving = false;
          Swal.fire('Error', err.error?.message || 'Failed to update Source', 'error');
        }
      });
    } else {
      this.settingsService.createChannel(payload).subscribe({
        next: (res: any) => {
          this.saving = false;
          if (res.success) {
            showImpressiveSuccess('Source added');
            this.loadItems();
            this.closeModal();
          }
        },
        error: (err: any) => {
          this.saving = false;
          Swal.fire('Error', err.error?.message || 'Failed to create Source', 'error');
        }
      });
    }
  }

  deleteItem(id: number) {
    Swal.fire({ 
      title: 'Are you sure?', 
      text: 'This Source will be permanently deleted.', 
      icon: 'warning', 
      showCancelButton: true, 
      confirmButtonText: 'Yes, delete it!', 
      confirmButtonColor: '#ef4444' 
    }).then((result) => {
      if (result.isConfirmed) {
        this.settingsService.deleteChannel(id).subscribe({
          next: (res: any) => {
            if (res.success) {
              showImpressiveSuccess('Source deleted');
              this.loadItems();
            }
          },
          error: (err: any) => {
            Swal.fire('Error', err.error?.message || 'Failed to delete Source', 'error');
          }
        });
      }
    });
  }
}
