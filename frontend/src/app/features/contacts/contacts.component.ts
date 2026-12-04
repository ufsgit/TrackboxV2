
import { 
  showImpressiveSuccess, 
  showLeadCreatedSuccess, 
  showLeadUpdatedSuccess, 
  showLeadDeletedSuccess, 
  showStatusUpdatedSuccess, 
  showConfirmDelete, 
  showPremiumError, 
  showPremiumWarning 
} from '../../core/utils/impressive-alert';
import { Component, OnInit, HostListener, Inject } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { ApplicationsService } from '../../core/services/applications.service';
import { ReceiptsService } from '../../core/services/receipts.service';
import { VisasService } from '../../core/services/visas.service';
import { SystemSettingsService } from '../../core/services/system-settings.service';
import { CompanyConfigService } from '../../core/services/company-config.service';
import { environment } from '../../../environments/environment';
import Swal from 'sweetalert2';
import { AnimationService } from '../../core/services/animation.service';
import { ConfettiService } from '../../core/services/confetti.service';
import { CourseService, Course } from '../../core/services/course.service';
import { ChatModalComponent } from '../shared/chat-modal/chat-modal.component';
import { TimelineComponent } from './components/timeline/timeline.component';
import { UpdateLeadStatusModalComponent } from '../../shared/components/update-lead-status-modal/update-lead-status-modal.component';
import { WhatsappQrMsgComponent } from '../whatsapp-qr-msg/whatsapp-qr-msg.component';
import { ContactQualificationsComponent } from '../../shared/components/contact-qualifications/contact-qualifications.component';
import { ContactWorkExperiencesComponent } from '../../shared/components/contact-work-experiences/contact-work-experiences.component';
import { ContactTasksComponent } from '../../shared/components/contact-tasks/contact-tasks.component';
import { ContactVisaComponent } from '../../shared/components/contact-visa/contact-visa.component';
import { ContactPteComponent } from '../../shared/components/contact-pte/contact-pte.component';
import { QualificationsService } from '../../core/services/qualifications.service';
import { WorkExperiencesService } from '../../core/services/work-experiences.service';
import { SocketService } from '../../core/services/socket.service';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-contacts',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    RouterLink, 
    ChatModalComponent, 
    TimelineComponent, 
    UpdateLeadStatusModalComponent, 
    WhatsappQrMsgComponent,
    ContactQualificationsComponent,
    ContactWorkExperiencesComponent,
    ContactTasksComponent,
    ContactVisaComponent,
    ContactPteComponent
  ],
  templateUrl: './contacts.component.html',
  styleUrls: ['./contacts.component.css']
})
export class ContactsComponent implements OnInit {
  baseUrl = environment.socketUrl;
  enableWhatsappQr: boolean = environment.enableWhatsappQr ?? false;
  contacts: any[] = [];
  loading = false;
  showModal = false;
  searchQuery = '';
  activeTag = '';
  activeChannel = '';
  activeStatus = '';
  activeAgent = '';

  // WhatsApp QR Messages Modal State
  isWaMsgModalOpen = false;
  selectedWaContact: any = null;
  activeEnquiryFor = '';
  activeFollowupPreset: string = '';
  activeFollowupDate: string = '';
  customFollowupDate: string = '';
  activeFollowupFrom: string = '';
  activeFollowupTo: string = '';
  customFollowupFrom: string = '';
  customFollowupTo: string = '';
  followupDateLabel: string = '';
  allTags: string[] = [];
  transferredOnly: boolean = true;
  filterWithApplications: boolean = false;
  activeAppStatusFilter: string = '';
  activeReceiptTypeFilter: string = '';
  statuses: any[] = [];
  editingContactId: number | null = null;
  agents: any[] = [];
  isAdmin = false;
  openDropdownId: number | null = null;
  showImportExportDropdown = false;
  returnUrl: string | null = null;
  courses: Course[] = [];
  selectedCourseDetails: Course | null = null;
  // Quick Status Modal
  showQuickStatusModal = false;
  quickStatusLoading = false;
  quickStatusContactId: number | null = null;
  quickStatusContactName: string = '';
  quickStatusData = {
    status: '',
    status_id: null as number | null,
    status_name: '',
    remark: '',
    remarks: '',
    follow_up_date: '',
    branch: '',
    branch_id: null as number | null,
    branch_name: '',
    department: '',
    department_id: null as number | null,
    department_name: '',
    assign_type: 'employee',
    assigned_employee: '',
    loss_reason: ''
  };

  // Embedded Chat Modal
  showChatModal = false;
  activeChatContactId: number | null = null;
  activeChatConvoId: number | null = null;
  activeChatContact: any = null;

  // Pagination
  currentPage = 1;
  pageSize = 15;
  totalContacts = 0;
  overallTotalContacts = 0;
  totalPages = 1;

  // Lead Checkbox Selection State
  selectedContactIds: Set<number> = new Set();
  isAllSelected = false;

  toggleSelectAll() {
    if (this.isAllSelected) {
      this.selectedContactIds.clear();
      this.isAllSelected = false;
    } else {
      this.contacts.forEach(c => {
        if (c.id) this.selectedContactIds.add(c.id);
      });
      this.isAllSelected = true;
    }
  }

  toggleSelectContact(contactId: number, event: Event) {
    event.stopPropagation();
    if (this.selectedContactIds.has(contactId)) {
      this.selectedContactIds.delete(contactId);
    } else {
      this.selectedContactIds.add(contactId);
    }
    this.updateSelectAllStatus();
  }

  isContactSelected(contactId: number): boolean {
    return this.selectedContactIds.has(contactId);
  }

  updateSelectAllStatus() {
    if (!this.contacts || this.contacts.length === 0) {
      this.isAllSelected = false;
      return;
    }
    this.isAllSelected = this.contacts.every(c => this.selectedContactIds.has(c.id));
  }

  clearSelection() {
    this.selectedContactIds.clear();
    this.isAllSelected = false;
  }

  // Calendar View State
  viewMode: 'list' | 'calendar' = 'list';
  calendarCurrentDate = new Date();
  calendarWeeks: any[][] = [];
  calendarAllLeads: any[] = [];
  calendarLoading = false;
  
  // Daily Leads Modal State
  showDailyLeadsModal = false;
  selectedDailyDate: Date | null = null;
  selectedDailyLeads: any[] = [];

  toggleDropdown(contactId: number, event: Event) {
    event.stopPropagation();
    this.showImportExportDropdown = false;
    if (this.openDropdownId === contactId) {
      this.openDropdownId = null;
    } else {
      this.openDropdownId = contactId;
    }
  }

  toggleImportExportDropdown(event: Event) {
    event.stopPropagation();
    this.openDropdownId = null;
    this.showImportExportDropdown = !this.showImportExportDropdown;
  }

  isChannelDropdownOpen = false;
  isStatusDropdownOpen = false;
  isAgentDropdownOpen = false;
  isTagDropdownOpen = false;
  isEnquiryForDropdownOpen = false;
  isFollowupDateDropdownOpen = false;

  toggleFilterDropdown(dropdownName: string, event: Event) {
    event.stopPropagation();
    
    if (dropdownName !== 'channel') this.isChannelDropdownOpen = false;
    if (dropdownName !== 'status') this.isStatusDropdownOpen = false;
    if (dropdownName !== 'agent') this.isAgentDropdownOpen = false;
    if (dropdownName !== 'tag') this.isTagDropdownOpen = false;
    if (dropdownName !== 'enquiryFor') this.isEnquiryForDropdownOpen = false;
    if (dropdownName !== 'followupDate') this.isFollowupDateDropdownOpen = false;

    switch(dropdownName) {
      case 'channel': this.isChannelDropdownOpen = !this.isChannelDropdownOpen; break;
      case 'status': this.isStatusDropdownOpen = !this.isStatusDropdownOpen; break;
      case 'agent': 
        this.isAgentDropdownOpen = !this.isAgentDropdownOpen; 
        if (this.isAgentDropdownOpen) {
          this.agentSearchText = '';
        }
        break;
      case 'tag': this.isTagDropdownOpen = !this.isTagDropdownOpen; break;
      case 'enquiryFor': this.isEnquiryForDropdownOpen = !this.isEnquiryForDropdownOpen; break;
      case 'followupDate': this.isFollowupDateDropdownOpen = !this.isFollowupDateDropdownOpen; break;
    }
  }

  @HostListener('document:click')
  closeDropdowns() {
    this.openDropdownId = null;
    this.showImportExportDropdown = false;
    this.isChannelDropdownOpen = false;
    this.isStatusDropdownOpen = false;
    this.isAgentDropdownOpen = false;
    this.isTagDropdownOpen = false;
    this.isEnquiryForDropdownOpen = false;
    this.isFollowupDateDropdownOpen = false;
  }

  // Lead Details Panel
  showDetailPanel = false;
  selectedContact: any = null;
  detailLoading = false;
  detailActiveTab = 'Profile';

  dummyTimeline: any[] = [];
  dummyQuotations: any[] = [];
  dummyPOs: any[] = [];
  contactDocuments: any[] = [];
  dummyNotes: any[] = [];
  dummyActivities: any[] = [];
  dummyHistory: any[] = [];
  
  // File Upload Modal
  showUploadDocumentModal = false;
  uploadDocData: any = {
    documentType: '',
    file: null,
    fileName: '',
    fileSize: '',
    fileType: '',
    previewUrl: null,
    safePreviewUrl: null,
    previewBlobUrl: null,
    isImage: false,
    isPdf: false,
    notes: ''
  };
  uploadingDoc = false;
  documentOptions = ['Passport', 'Visa', 'Offer Letter', 'Resume', 'Other'];

  // Bulk Import Modal
  showBulkImportModal = false;
  bulkImportLoading = false;
  selectedImportFile: File | null = null;
  totalFileLeads = 0;
  bulkImportUsers: any[] = [];
  userAllocations: { userId: number, userName: string, count: number }[] = [];
  
  // New Bulk Import UI State
  globalImportSettings = {
    branch_id: '',
    department_id: '',
    status_id: '',
    enquiry_source_id: '',
    assigned_to: ''
  };
  parsedLeadsPreview: any[] = [];

  // ─── Bulk Transfer State ───
  showBulkTransferModal: boolean = false;
  bulkTransferLoading: boolean = false;
  bulkTransferScope: 'selected' | 'filter' = 'selected';
  bulkTransferFromAgent: string = 'all';
  bulkTransferFromStatus: string = 'all';
  bulkTransferFromBranch: string = 'all';
  bulkTransferTargetType: 'single' | 'split' = 'single';
  bulkTransferTargetAgent: any = '';
  bulkTransferBranch: string = '';
  bulkTransferDepartment: string = '';
  bulkTransferStatus: string = '';
  bulkTransferRemarks: string = '';
  bulkTransferAllocations: { userId: any; userName: string; count: number }[] = [];
  showImportDetailsView = false; // Used to toggle full page import view

  openUploadDocumentModal() {
    this.clearSelectedFile();
    this.uploadDocData = {
      documentType: '',
      file: null,
      fileName: '',
      fileSize: '',
      fileType: '',
      previewUrl: null,
      safePreviewUrl: null,
      previewBlobUrl: null,
      isImage: false,
      isPdf: false,
      notes: ''
    };
    this.uploadingDoc = false;
    this.showUploadDocumentModal = true;
  }

  closeUploadDocumentModal() {
    if (this.uploadingDoc) return;
    this.clearSelectedFile();
    this.showUploadDocumentModal = false;
  }

  onFileSelected(event: any) {
    if (event.target.files && event.target.files.length > 0) {
      this.handleSelectedFile(event.target.files[0]);
    }
  }

  onFileDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      this.handleSelectedFile(event.dataTransfer.files[0]);
    }
  }

  handleSelectedFile(file: File) {
    if (this.uploadDocData.previewBlobUrl) {
      try { URL.revokeObjectURL(this.uploadDocData.previewBlobUrl); } catch (_) {}
    }

    const fileSizeStr = file.size < 1024 * 1024
      ? (file.size / 1024).toFixed(1) + ' KB'
      : (file.size / (1024 * 1024)).toFixed(2) + ' MB';

    const isImage = file.type ? file.type.startsWith('image/') : /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(file.name);
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const blobUrl = URL.createObjectURL(file);

    this.uploadDocData.file = file;
    this.uploadDocData.fileName = file.name;
    this.uploadDocData.fileSize = fileSizeStr;
    this.uploadDocData.isImage = isImage;
    this.uploadDocData.isPdf = isPdf;
    this.uploadDocData.previewBlobUrl = blobUrl;
    this.uploadDocData.safePreviewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl);

    if (isImage) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.uploadDocData.previewUrl = e.target.result;
      };
      reader.readAsDataURL(file);
    } else {
      this.uploadDocData.previewUrl = null;
    }
  }

  clearSelectedFile(event?: Event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    if (this.uploadDocData.previewBlobUrl) {
      try { URL.revokeObjectURL(this.uploadDocData.previewBlobUrl); } catch (_) {}
    }
    this.uploadDocData.file = null;
    this.uploadDocData.fileName = '';
    this.uploadDocData.fileSize = '';
    this.uploadDocData.isImage = false;
    this.uploadDocData.isPdf = false;
    this.uploadDocData.previewUrl = null;
    this.uploadDocData.safePreviewUrl = null;
    this.uploadDocData.previewBlobUrl = null;

    const nativeInput = document.getElementById('fileUploadInputNative') as HTMLInputElement;
    if (nativeInput) {
      nativeInput.value = '';
    }
  }

  openPdfPreview() {
    if (this.uploadDocData.previewBlobUrl) {
      window.open(this.uploadDocData.previewBlobUrl, '_blank');
    }
  }

  saveDocument() {
    if (!this.uploadDocData.documentType) {
      Swal.fire('Error', 'Please select a document type.', 'error');
      return;
    }
    if (!this.uploadDocData.file) {
      Swal.fire('Error', 'Please choose a file.', 'error');
      return;
    }

    this.uploadingDoc = true;
    const formData = new FormData();
    formData.append('documentType', this.uploadDocData.documentType);
    formData.append('notes', this.uploadDocData.notes || '');
    formData.append('file', this.uploadDocData.file);

    this.api.upload(`/contacts/${this.selectedContact.id}/documents`, formData).subscribe({
      next: (res: any) => {
        this.uploadingDoc = false;
        if (res.success) {
          this.showAction('Document uploaded successfully to Cloudflare!');
          this.loadDocuments(this.selectedContact.id);
          this.closeUploadDocumentModal();
        }
      },
      error: (err) => {
        this.uploadingDoc = false;
        Swal.fire('Error', err.error?.message || 'Error uploading document to Cloudflare', 'error');
      }
    });
  }

  clearDocument() {
    this.clearSelectedFile();
    this.uploadDocData.documentType = '';
    this.uploadDocData.notes = '';
  }

  branches: any[] = [];
  departments: any[] = [];
  employees: any[] = [];
  leadStatuses: any[] = [];
  dummyLossReasons = ['Price too high', 'Bought from competitor', 'No longer needed', 'Missing features', 'Poor communication'];

  //  showAdvancedFilters = false;
  
  leadFields: any[] = [];
  groupedLeadFields: { categoryName: string, fields: any[] }[] = [];
  activeCategoryTab: string = 'all';

  getCategoryMeta(categoryName: string) {
    const name = (categoryName || '').toLowerCase();
    if (name.includes('educat') || name.includes('study') || name.includes('degree') || name.includes('course') || name.includes('acad')) {
      return {
        icon: 'bi-mortarboard-fill',
        color: '#2563eb',
        bg: '#eff6ff',
        label: categoryName
      };
    }
    if (name.includes('person') || name.includes('identity') || name.includes('profile') || name.includes('bio') || name.includes('passport')) {
      return {
        icon: 'bi-person-badge-fill',
        color: '#059669',
        bg: '#ecfdf5',
        label: categoryName
      };
    }
    if (name.includes('visa') || name.includes('travel') || name.includes('immigrat')) {
      return {
        icon: 'bi-airplane-fill',
        color: '#d97706',
        bg: '#fffbeb',
        label: categoryName
      };
    }
    if (name.includes('pte') || name.includes('ielts') || name.includes('toefl') || name.includes('test') || name.includes('exam') || name.includes('score') || name.includes('tutor')) {
      return {
        icon: 'bi-patch-check-fill',
        color: '#7c3aed',
        bg: '#f5f3ff',
        label: categoryName
      };
    }
    if (name.includes('about') || name.includes('hobby') || name.includes('hobbies') || name.includes('interest')) {
      return {
        icon: 'bi-stars',
        color: '#e11d48',
        bg: '#fff1f2',
        label: categoryName
      };
    }
    return {
      icon: 'bi-folder2-open',
      color: '#4f46e5',
      bg: '#eef2ff',
      label: categoryName
    };
  }

  getTotalCustomFields(): number {
    return this.groupedLeadFields ? this.groupedLeadFields.reduce((acc, g) => acc + (g.fields ? g.fields.length : 0), 0) : 0;
  }

  getFilledCustomFieldsCount(group?: any): number {
    if (!this.newContact || !this.newContact.custom_field_values) return 0;
    const fields = group ? group.fields : (this.leadFields || []);
    return fields.filter((f: any) => {
      const v = this.newContact.custom_field_values[f.id];
      return v !== null && v !== undefined && v !== '';
    }).length;
  }

  // Application Settings Data
  intakes: any[] = [];
  years: any[] = [];
  appStatuses: any[] = [];
  enquiryFors: any[] = [];
  channels: any[] = [];
  countries: string[] = ['New Zealand'];
  universities: any[] = [];

  // Dynamic Filtering Helpers
  getFilteredDepartments(branchName: string) {
    if (!branchName) return [];
    const branch = this.branches.find(b => b.name === branchName || String(b.name).toLowerCase().trim() === String(branchName).toLowerCase().trim());
    if (!branch) return [];
    return this.departments.filter(d => Number(d.branch_id) === Number(branch.id));
  }

  getFilteredEmployees(branchName: string, departmentName: string) {
    if (!branchName || !departmentName) return [];
    const branch = this.branches.find(b => b.name === branchName || String(b.name).toLowerCase().trim() === String(branchName).toLowerCase().trim());
    const branchId = branch ? Number(branch.id) : null;
    const dept = this.departments.find(d => (d.name === departmentName || String(d.name).toLowerCase().trim() === String(departmentName).toLowerCase().trim()) && (branchId ? Number(d.branch_id) === branchId : true));
    const deptId = dept ? Number(dept.id) : null;

    return (this.employees || []).filter(e => {
      const matchBranch = branchId ? (Number(e.branch_id) === branchId || String(e.branch_name || '').toLowerCase().trim() === String(branchName).toLowerCase().trim()) : true;
      const matchDept = deptId ? (Number(e.department_id) === deptId || String(e.department_name || '').toLowerCase().trim() === String(departmentName).toLowerCase().trim()) : true;
      return matchBranch && matchDept;
    });
  }

  getEmployeeName(employeeId: any): string {
    if (!employeeId) return '';
    const emp = this.employees.find(e => e.id == employeeId) || this.agents.find(a => a.id == employeeId);
    return emp ? emp.name : '';
  }

  get canShowAgentFilter(): boolean {
    return this.isAdmin || (this.agents && this.agents.length > 0);
  }

  get currentUserId(): number | null {
    const u = this.auth.currentUser;
    return u ? (u.id || u.userId || null) : null;
  }

  isCurrentUser(id: any): boolean {
    return this.currentUserId !== null && Number(this.currentUserId) === Number(id);
  }

  // Application Data
  selectedContactApplications: any[] = [];
  loadingApplications: boolean = false;
  selectedContactLeads: any[] = [];
  applicationHistory: any[] = [];

  showAddApplicationModal = false;
  showAppHistoryModal = false;
  currentApplication: any = {
    country: 'New Zealand',
    university: '',
    course: '',
    intake_id: '',
    year_id: '',
    status_id: '',
    description: ''
  };

  // Receipts State
  selectedContactReceipts: any[] = [];
  receiptTypes: any[] = [];
  loadingReceipts = false;
  totalReceiptAmount = 0;
  showAddReceiptModal = false;
  currentReceipt: any = {
    receipt_type_id: '',
    receipt_type_name: '',
    amount: '',
    receipt_date: new Date().toISOString().split('T')[0],
    description: ''
  };

  // Qualifications & Work Experiences Counts
  qualificationsCount: number = 0;
  experiencesCount: number = 0;
  tasksCount: number = 0;
  applicationsCount: number = 0;
  receiptsCount: number = 0;
  documentsCount: number = 0;
  loadedDetailTabs: Set<string> = new Set<string>();
  contactVisaStatus: string = '';

  // Student Basic Profile inline edit
  isEditingStudentProfile: boolean = false;
  editingStudentProfileText: string = '';
  isSavingStudentProfile: boolean = false;

  startEditStudentProfile(): void {
    this.editingStudentProfileText = this.selectedContact?.student_basic_profile || '';
    this.isEditingStudentProfile = true;
  }

  cancelEditStudentProfile(): void {
    this.isEditingStudentProfile = false;
    this.editingStudentProfileText = '';
  }

  saveStudentBasicProfile(): void {
    if (!this.selectedContact?.id) return;
    this.isSavingStudentProfile = true;
    const payload = {
      student_basic_profile: this.editingStudentProfileText.trim()
    };
    this.api.put(`/contacts/${this.selectedContact.id}`, payload).subscribe({
      next: (res: any) => {
        this.isSavingStudentProfile = false;
        if (res.success) {
          const updatedVal = this.editingStudentProfileText.trim();
          this.selectedContact.student_basic_profile = updatedVal;
          const match = this.contacts.find((c: any) => c.id === this.selectedContact.id);
          if (match) {
            match.student_basic_profile = updatedVal;
          }
          this.isEditingStudentProfile = false;
          this.showAction('Student basic profile updated successfully');
        } else {
          Swal.fire('Error', res.message || 'Failed to update student profile', 'error');
        }
      },
      error: (err: any) => {
        this.isSavingStudentProfile = false;
        Swal.fire('Error', err.error?.message || 'Error updating student profile', 'error');
      }
    });
  }

  onVisaStatusChange(status: string): void {
    this.contactVisaStatus = status;
  }

  getVisaStatusBadgeClass(): string {
    switch (this.contactVisaStatus) {
      case 'Preparation': return 'bg-secondary text-white';
      case 'Ready': return 'bg-info text-white';
      case 'Submitted': return 'bg-primary text-white';
      case 'Under Assessment': return 'bg-purple text-white';
      case 'RFI-PPI': return 'bg-warning text-dark';
      case 'AIP': return 'bg-indigo text-white';
      case 'Approved': return 'bg-success text-white';
      case 'Declined': return 'bg-danger text-white';
      case 'Withdrawn': return 'bg-dark text-white';
      default: return 'bg-light text-dark border';
    }
  }

  contactPteStatus: string = '';

  onPteStatusChange(status: string): void {
    this.contactPteStatus = status;
  }

  getPteStatusBadgeClass(): string {
    switch (this.contactPteStatus) {
      case 'Recommended': return 'bg-info text-white';
      case 'Referred': return 'bg-warning text-dark';
      case 'Joined': return 'bg-primary text-white';
      case 'Target Achieved': return 'bg-success text-white';
      case 'Application': return 'bg-purple text-white';
      default: return 'bg-light text-dark border';
    }
  }
  selectedContactQualifications: any[] = [];
  loadingQualifications = false;
  showAddQualificationModal = false;
  currentQualification: any = {
    id: null,
    qualification: '',
    institution: '',
    completion_year: '',
    percentage_cgpa: '',
    backlogs: '0',
    study_gap: '',
    is_highest: 0,
    sort_order: 0
  };

  // Work Experience State
  selectedContactExperiences: any[] = [];
  loadingExperiences = false;
  showAddExperienceModal = false;
  currentExperience: any = {
    id: null,
    employer: '',
    position: '',
    experience: '',
    from_date: '',
    to_date: '',
    is_current: 0,
    sort_order: 0
  };

  // Visa State
  currentVisa: any = {
    status: 'Submitted',
    visa_date: new Date().toISOString().split('T')[0],
    description: ''
  };
  loadingVisa = false;
  visaCounts = {
    submitted_count: 0,
    approved_count: 0,
    total_history_count: 0
  };
  visaHistoryList: any[] = [];
  loadingVisaHistory = false;
  selectedVisaHistoryFilter: string = ''; // '' | 'Submitted' | 'Approved'
  showVisaHistoryModal = false;

  showAddLeadModal = false;
  currentLead: any = {
    enquiry_for_id: '',
    status: 'New',
    loss_reason: '',
    assigned_to: '',
    follow_up_date: '',
    remark: ''
  };

  newContact: any = {
    name: '',
    phone: '',
    country_code: '+91',
    secondary_phone: '',
    secondary_country_code: '+91',
    email: '',
    address: '',
    student_basic_profile: '',
    company: '',
    enquiry_for_id: null,
    status: '',
    status_id: null,
    status_name: '',
    remark: '',
    remarks: '',
    follow_up_date: '',
    tags: 'lead',
    channel_preference: '',
    assigned_to: '',
    branch: '',
    branch_id: null,
    branch_name: '',
    department: '',
    department_id: null,
    department_name: '',
    assign_type: 'employee',
    assigned_employee: '',
    loss_reason: '',
    custom_field_values: {} as Record<string, string>
  };

  // Quotation Modal
  isQuoteModalOpen = false;
  editingQuote: any = null;
  toastMessage = '';
  toastTimeout: any;

  openQuoteModal(quote: any = null) {
    if (quote) {
      this.editingQuote = { ...quote };
    } else {
      this.editingQuote = {
        id: 'QT-' + new Date().getFullYear() + '-' + Math.floor(100 + Math.random() * 900),
        client: this.selectedContact ? this.selectedContact.name : '',
        email: this.selectedContact ? this.selectedContact.email : '',
        date: new Date().toISOString().split('T')[0],
        amount: '',
        status: 'Pending Approval'
      };
    }
    this.isQuoteModalOpen = true;
  }

  closeQuoteModal() {
    this.isQuoteModalOpen = false;
    this.editingQuote = null;
  }

  submitQuote() {
    this.showAction('Quotation saved successfully!');
    this.closeQuoteModal();
  }

  showAction(message: string) {
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastMessage = message;
    this.toastTimeout = setTimeout(() => {
      this.toastMessage = '';
    }, 3000);
  }

  triggerSaveAnimation() {
    const doc = this.document;

    if (!doc.getElementById('__save-anim-styles-v4')) {
      const styleEl = doc.createElement('style');
      styleEl.id = '__save-anim-styles-v4';
      styleEl.textContent = `
        .crm-overlay {
          position: fixed; inset: 0;
          background: rgba(10,9,11,0.82);
          backdrop-filter: blur(10px) saturate(1.05);
          -webkit-backdrop-filter: blur(10px) saturate(1.05);
          display: flex; align-items: center; justify-content: center;
          opacity: 0; z-index: 999999; visibility: hidden;
        }
        .crm-overlay.show { visibility: visible; animation: overlay-in .7s cubic-bezier(.22,.8,.3,1) forwards; }
        .crm-overlay.hide { animation: overlay-out .6s ease forwards; }
        @keyframes overlay-in { 0%{opacity:0} 100%{opacity:1} }
        @keyframes overlay-out { 0%{opacity:1} 100%{opacity:0;visibility:hidden} }

        .crm-dust {
          position: absolute; width: 3px; height: 3px; border-radius: 50%;
          background: #10b981; opacity: 0;
        }
        .crm-overlay.show .crm-dust { animation: drift 4.5s ease-in-out infinite; }
        .crm-dust:nth-child(1) { top:32%; left:30%; animation-delay:.2s; }
        .crm-dust:nth-child(2) { top:64%; left:68%; animation-delay:1.1s; }
        .crm-dust:nth-child(3) { top:70%; left:34%; animation-delay:2s; }
        .crm-dust:nth-child(4) { top:28%; left:66%; animation-delay:.7s; }
        @keyframes drift {
          0%{opacity:0;transform:translateY(0)} 30%{opacity:.55} 100%{opacity:0;transform:translateY(-26px)}
        }

        .crm-confirm {
          position: relative; display: flex; flex-direction: column; align-items: center;
          text-align: center; transform: translateY(10px) scale(0.97); opacity: 0;
        }
        .crm-overlay.show .crm-confirm { animation: confirm-in .8s cubic-bezier(.19,.83,.28,1) forwards .1s; }
        @keyframes confirm-in { to{transform:translateY(0) scale(1);opacity:1;} }

        .crm-ring-wrap { position: relative; width: 104px; height: 104px; margin-bottom: 26px; }
        .crm-ring-glow {
          position: absolute; inset: -30px; border-radius: 50%;
          background: radial-gradient(circle, rgba(16,185,129,0.25), transparent 65%);
          opacity: 0;
        }
        .crm-overlay.show .crm-ring-glow { animation: glow-pulse 2.4s ease .5s forwards; }
        @keyframes glow-pulse { 0%{opacity:0} 35%{opacity:1} 100%{opacity:0.35} }

        .crm-ring-wrap svg { width: 100%; height: 100%; }
        .crm-ring { stroke-dasharray: 289; stroke-dashoffset: 289; }
        .crm-overlay.show .crm-ring { animation: ring-draw 1s cubic-bezier(.4,.0,.2,1) forwards .05s; }
        @keyframes ring-draw { to{stroke-dashoffset:0} }

        .crm-check { stroke-dasharray: 40; stroke-dashoffset: 40; }
        .crm-overlay.show .crm-check { animation: check-draw .55s ease forwards 1.0s; }
        @keyframes check-draw { to{stroke-dashoffset:0} }

        .crm-confirm h2 {
          font-family: 'Fraunces', serif; font-style: italic; font-weight: 500; font-size: 34px;
          margin: 0 0 10px; letter-spacing: -0.01em; opacity: 0; transform: translateY(8px);
          color: #ffffff;
        }
        .crm-overlay.show .crm-confirm h2 { animation: text-up .6s ease forwards 1.35s; }
        @keyframes text-up { to{opacity:1;transform:translateY(0)} }

        .crm-confirm .crm-meta {
          font-size: 12.5px; letter-spacing: 0.06em; text-transform: uppercase; color: #9C968E;
          opacity: 0; transform: translateY(6px);
        }
        .crm-overlay.show .crm-confirm .crm-meta { animation: text-up .6s ease forwards 1.55s; }
        .crm-confirm .crm-meta .crm-gold { color: #10b981; }

        .crm-confirm .crm-rule {
          width: 34px; height: 1px; background: #10b981; margin: 16px 0 14px;
          opacity: 0; transform: scaleX(0); transform-origin: center;
        }
        .crm-overlay.show .crm-confirm .crm-rule { animation: rule-in .5s ease forwards 1.45s; }
        @keyframes rule-in { to{opacity:0.6;transform:scaleX(1)} }
      `;
      doc.head.appendChild(styleEl);
    }

    const overlay = doc.createElement('div');
    overlay.className = 'crm-overlay';

    const contactName = this.selectedContact ? this.selectedContact.name : 'System Record';
    const timestamp = new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit', second:'2-digit' });

    overlay.innerHTML = `
      <span class="crm-dust"></span><span class="crm-dust"></span><span class="crm-dust"></span><span class="crm-dust"></span>
      <div class="crm-confirm">
        <div class="crm-ring-wrap">
          <div class="crm-ring-glow"></div>
          <svg viewBox="0 0 104 104" fill="none">
            <circle class="crm-ring" cx="52" cy="52" r="46" stroke="#10b981" stroke-width="1.4"/>
            <path class="crm-check" d="M35 54l12 12 24-26" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <h2>Saved</h2>
        <div class="crm-rule"></div>
        <div class="crm-meta">${contactName} <span class="crm-gold">·</span> ${timestamp}</div>
      </div>
    `;

    doc.body.appendChild(overlay);

    // Trigger animation cleanly
    requestAnimationFrame(() => {
      overlay.classList.add('show');
    });

    // Fire confetti when checkmark animates in (around 1000ms delay)
    setTimeout(() => {
      this.confettiService.fireSuccessBurst();
    }, 1000);

    setTimeout(() => {
      overlay.classList.remove('show');
      overlay.classList.add('hide');
      setTimeout(() => overlay.remove(), 600);
    }, 2800);
  }


  get today(): string {
    return new Date().toISOString().split('T')[0];
  }

  constructor(
    private api: ApiService, 
    private router: Router,
    private route: ActivatedRoute,
    private auth: AuthService,
    private appsService: ApplicationsService,
    private receiptsService: ReceiptsService,
    private qualService: QualificationsService,
    private workExpService: WorkExperiencesService,
    private visasService: VisasService,
    private settingsService: SystemSettingsService,
    private animationService: AnimationService,
    private confettiService: ConfettiService,
    private courseService: CourseService,
    private socketService: SocketService,
    public companyConfigService: CompanyConfigService,
    @Inject(DOCUMENT) private document: Document,
    private sanitizer: DomSanitizer
  ) {}

  get isEmailEnabled(): boolean {
    return this.companyConfigService.isEmailEnabled();
  }

  get canFilterAgents(): boolean {
    return true; // Available for all users in this CRM
  }

  get canTransferLeads(): boolean {
    return this.auth.hasRole('admin', 'superadmin') || (this.agents && this.agents.length > 1);
  }

  ngOnInit() {
    this.isAdmin = this.auth.hasRole('admin', 'superadmin', 'manager');
    this.initEmailStatusSocket();
    if (this.enableWhatsappQr) {
      this.initWhatsappUnreadSocket();
    }
    this.loadContacts();
    this.loadTags();
    this.loadLeadFields();
    this.loadAgents();
    this.loadApplicationSettings();
    this.loadBranches();
    this.loadDepartments();
    this.loadLeadStatuses();
    this.loadDocumentTypes();
    this.loadChannels();
    this.loadCourses();
    this.loadUniversities();
    this.loadEmailTemplates();
    this.loadCountryCodes();

    // Handle deep-link from report pages: ?contactId=X&action=profile|followup
    this.route.queryParams.subscribe(params => {
      let shouldFilter = false;
      if (params['has_applications'] === '1' || params['has_applications'] === 'true') {
        this.filterWithApplications = true;
        shouldFilter = true;
      }
      if (params['app_status']) {
        this.activeAppStatusFilter = params['app_status'];
        shouldFilter = true;
      }
      if (params['receipt_type']) {
        this.activeReceiptTypeFilter = params['receipt_type'];
        shouldFilter = true;
      }
      if (params['status']) {
        this.activeStatus = params['status'];
        shouldFilter = true;
      }
      if (params['enquiry_for']) {
        this.activeEnquiryFor = params['enquiry_for'];
        shouldFilter = true;
      }
      if (params['transferred_only'] !== undefined) {
        this.transferredOnly = params['transferred_only'] === 'true' || params['transferred_only'] === '1';
        shouldFilter = true;
      }
      if (shouldFilter) {
        this.applyFilters();
      }
      const contactId = params['contactId'];
      const action = params['action'];
      if (action === 'new' || action === 'add' || params['openAdd'] === 'true') {
        setTimeout(() => {
          this.openAddModal();
          this.router.navigate([], { queryParams: {}, replaceUrl: true });
        }, 150);
      }
      if (params['returnUrl']) {
        this.returnUrl = params['returnUrl'];
        try {
          sessionStorage.setItem('contact_detail_return_url', params['returnUrl']);
        } catch (e) {}
      } else {
        this.returnUrl = null;
        try {
          sessionStorage.removeItem('contact_detail_return_url');
        } catch (e) {}
      }
      if (contactId) {
        const targetTab = params['tab'] || (action === 'application' ? 'Application' : 'Profile');
        // Wait for contacts to load, then open
        const tryOpen = () => {
          const contact = this.contacts.find((c: any) => String(c.id) === String(contactId));
          if (contact) {
            if (action === 'followup') {
              this.openQuickStatusModal(contact);
            } else {
              this.openDetailPanel(contact, targetTab);
            }
            // Clear query params so it doesn't re-trigger on re-navigation
            this.router.navigate([], { queryParams: {}, replaceUrl: true });
          } else if (this.loading) {
            setTimeout(tryOpen, 300);
          } else {
            // Contact not in current page — fetch directly
            this.api.get('/contacts/' + contactId).subscribe({
              next: (res: any) => {
                if (res.success && res.data) {
                  const c = { ...res.data, tags: Array.isArray(res.data.tags) ? res.data.tags : JSON.parse(res.data.tags || '[]') };
                  if (action === 'followup') {
                    this.openQuickStatusModal(c);
                  } else {
                    this.openDetailPanel(c, targetTab);
                  }
                  this.router.navigate([], { queryParams: {}, replaceUrl: true });
                }
              }
            });
          }
        };
        setTimeout(tryOpen, 400);
      }
    });
  }

  loadDocumentTypes() {
    this.settingsService.getDocumentTypes().subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          if (res.data.length > 0) {
            this.documentOptions = res.data.map((d: any) => d.name);
          }
        }
      },
      error: (err) => console.error('Failed to load document types', err)
    });
  }

  /** Returns true if the given status name has transfer=true in DB */
  isTransferStatus(statusName: string): boolean {
    if (!statusName) return false;
    const found = this.leadStatuses.find(s => s.name === statusName);
    if (!found) return false;
    const tr = found.transfer;
    return tr === true || tr === 1 || String(tr).toLowerCase() === 'true' || String(tr) === '1' || String(tr).toLowerCase() === 'yes';
  }

  loadChannels() {
    this.settingsService.getChannels().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.channels = res.data;
        }
      }
    });
  }

  isFollowupStatus(statusName: string): boolean {
    if (!statusName) return false;
    const found = this.leadStatuses.find(s => s.name === statusName);
    if (!found) return false;
    const fn = found.follow_needed;
    return fn === 'Yes' || fn === true || fn === 1 || String(fn).toLowerCase() === 'yes' || String(fn).toLowerCase() === 'true' || String(fn) === '1';
  }

  loadApplicationSettings() {
    this.settingsService.getIntakes().subscribe({ next: (res: any) => { if(res.success) this.intakes = res.data; }});
    this.settingsService.getYears().subscribe({ next: (res: any) => { if(res.success) this.years = res.data; }});
    this.settingsService.getAppStatuses().subscribe({ next: (res: any) => { if(res.success) this.appStatuses = res.data; }});
    this.settingsService.getEnquiryFors().subscribe({ next: (res: any) => { if(res.success) this.enquiryFors = res.data; }});
  }

  filterAgentBranch: string = '';
  filterAgentDepartment: string = '';
  agentSearchText: string = '';

  onFilterAgentBranchChange() {
    this.filterAgentDepartment = '';
  }

  onFilterAgentDepartmentChange() {
    // Handled dynamically
  }

  getFilteredAgentDepartments(): any[] {
    if (!this.filterAgentBranch) return this.departments || [];
    const b = (this.branches || []).find(br => 
      br.name === this.filterAgentBranch || 
      String(br.name).toLowerCase().trim() === String(this.filterAgentBranch).toLowerCase().trim()
    );
    if (!b) return this.departments || [];
    return (this.departments || []).filter(d => Number(d.branch_id) === Number(b.id));
  }

  getFilteredAgents(): any[] {
    let list = this.agents || [];
    if (this.agentSearchText && this.agentSearchText.trim()) {
      const q = this.agentSearchText.trim().toLowerCase();
      list = list.filter(a => 
        (a.name && a.name.toLowerCase().includes(q)) || 
        (a.email && a.email.toLowerCase().includes(q))
      );
    }
    return list;
  }

  clearAgentFilter(event?: Event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    this.activeAgent = '';
    this.agentSearchText = '';
    this.filterAgentBranch = '';
    this.filterAgentDepartment = '';
    this.isAgentDropdownOpen = false;
    this.applyFilters();
  }

  loadAgents() {
    this.api.get('/settings/team', { for_assignment: 'true' }).subscribe({
      next: (res: any) => {
        if (res.success && Array.isArray(res.data)) {
          this.employees = res.data;
          // Load active team members: Current user first, followed by team members sorted alphabetically
          this.agents = [...res.data]
            .filter((u: any) => u && u.is_active !== 0 && u.is_active !== false)
            .sort((a: any, b: any) => {
              if (this.isCurrentUser(a.id)) return -1;
              if (this.isCurrentUser(b.id)) return 1;
              return (a.name || '').localeCompare(b.name || '');
            });
        }
      },
      error: () => {
        const u = this.auth.currentUser;
        if (u && !this.agents.length) {
          const self = { id: u.id || u.userId, name: u.name || 'Me' };
          this.agents = [self];
          this.employees = [self];
        }
      }
    });
  }

  loadBranches() {
    this.api.get('/system-settings/branches').subscribe({
      next: (res: any) => {
        if (res.success) this.branches = res.data;
      }
    });
  }

  loadDepartments() {
    this.api.get('/system-settings/departments').subscribe({
      next: (res: any) => {
        if (res.success) this.departments = res.data;
      }
    });
  }

  countryCodes: any[] = [];
  selectedCountryCode: string = '+91';
  selectedSecondaryCountryCode: string = '+91';

  loadCountryCodes(): void {
    this.settingsService.getCountryCodes().subscribe({
      next: (res: any) => {
        if (res && res.success) {
          this.countryCodes = res.data || [];
          const def = this.countryCodes.find(c => c.is_default);
          if (def && !this.selectedCountryCode) {
            this.selectedCountryCode = def.country_code;
          }
        }
      },
      error: (err: any) => console.error('Failed to load country codes:', err)
    });
  }

  loadLeadStatuses() {
    this.settingsService.getStatuses().subscribe({
      next: (res: any) => {
        if (res.success) this.leadStatuses = res.data;
      }
    });
  }

  getStatusColor(statusName: string): string {
    if (!statusName) return '#94a3b8'; // default gray
    const status = this.leadStatuses.find(s => s.name === statusName);
    return status?.color || '#4f46e5'; // default primary
  }

  getSelectedAppStatusColor(): string {
    if (!this.currentApplication?.status_id) return '#94a3b8';
    const s = this.appStatuses.find((x: any) => x.id == this.currentApplication.status_id);
    return s?.color || '#6366f1';
  }

  getSelectedAppStatusName(): string {
    if (!this.currentApplication?.status_id) return 'Not Selected';
    const s = this.appStatuses.find((x: any) => x.id == this.currentApplication.status_id);
    return s?.name || 'Not Selected';
  }

  loadLeadFields() {
    this.api.get('/settings/lead-fields').subscribe({
      next: (res: any) => {
        if (res.success) {
          this.leadFields = res.data;
          const grouped: any = {};
          this.leadFields.forEach(f => {
            const cat = f.category_name || 'Uncategorized';
            if (!grouped[cat]) grouped[cat] = [];
            grouped[cat].push(f);
          });
          this.groupedLeadFields = Object.keys(grouped).map(cat => ({
            categoryName: cat,
            fields: grouped[cat]
          })).sort((a, b) => a.categoryName === 'Uncategorized' ? 1 : b.categoryName === 'Uncategorized' ? -1 : a.categoryName.localeCompare(b.categoryName));
        }
      }
    });
  }

  getCommonFilterParams(): any {
    const params: any = {};
    const sVal = (this.activeStatus || '').trim().toLowerCase();
    const isNotFollowUp = sVal === 'status is not follow up' || sVal === 'not follow up' || sVal === 'no follow up' || sVal === 'no date';
    if (!isNotFollowUp) {
      params.has_followup = 1;
    }
    if (this.searchQuery) params.search = this.searchQuery;
    if (this.activeTag) params.tags = this.activeTag;
    if (this.activeChannel) params.channel = this.activeChannel;
    if (this.activeStatus) params.status = this.activeStatus;
    if (this.activeAgent) params.agent = this.activeAgent;
    if (this.activeEnquiryFor) params.enquiry_for = this.activeEnquiryFor;
    if (this.transferredOnly) params.transferred_only = true;
    if (this.filterWithApplications) params.has_applications = 1;
    if (this.activeAppStatusFilter) params.app_status = this.activeAppStatusFilter;
    if (this.activeReceiptTypeFilter) params.receipt_type = this.activeReceiptTypeFilter;
    if (this.activeFollowupPreset) params.followup_preset = this.activeFollowupPreset;
    if (this.activeFollowupDate) params.followup_date = this.activeFollowupDate;
    if (this.activeFollowupFrom) params.followup_from = this.activeFollowupFrom;
    if (this.activeFollowupTo) params.followup_to = this.activeFollowupTo;
    return params;
  }

  loadContacts() {
    this.loading = true;
    const params: any = {
      page: this.currentPage,
      limit: this.pageSize,
      ...this.getCommonFilterParams()
    };
    
    this.api.get('/contacts', params).subscribe({
      next: (res: any) => {
        this.contacts = res.data
          .map((c: any) => ({
            ...c,
            tags: Array.isArray(c.tags) ? c.tags : JSON.parse(c.tags || '[]')
          }));
        this.totalContacts = res.total || 0;
        this.overallTotalContacts = res.overall_total !== undefined ? res.overall_total : (this.overallTotalContacts || this.totalContacts);
        this.totalPages = Math.max(1, Math.ceil(this.totalContacts / this.pageSize));
        this.updateSelectAllStatus();
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }


  loadTags() {
    this.api.get('/contacts/tags').subscribe({
      next: (res: any) => this.allTags = res.data
    });
  }

  applyFilters() {
    this.currentPage = 1;
    if (this.viewMode === 'calendar') {
      this.loadCalendarData(false);
    } else {
      this.loadContacts();
    }
  }

  toggleApplicationFilter() {
    this.filterWithApplications = !this.filterWithApplications;
    this.applyFilters();
  }

  toggleTransferredOnly() {
    this.transferredOnly = !this.transferredOnly;
    this.applyFilters();
  }

  onSearch() {
    this.applyFilters();
  }

  // Pagination methods
  onPageSizeChange() {
    this.currentPage = 1;
    this.loadContacts();
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadContacts();
  }

  nextPage() {
    this.goToPage(this.currentPage + 1);
  }

  prevPage() {
    this.goToPage(this.currentPage - 1);
  }

  get pageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(this.totalPages, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  get paginationStart(): number {
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get paginationEnd(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalContacts);
  }

  // ── Lead Detail Panel ──────────────────────────────────────────────────────

  openDetailPanel(contact: any, initialTab: string = 'Profile') {
    this.showDetailPanel = true;
    this.detailLoading = true;
    this.selectedContact = null;
    this.qualificationsCount = 0;
    this.experiencesCount = 0;
    this.tasksCount = 0;
    this.applicationsCount = 0;
    this.receiptsCount = 0;
    this.documentsCount = 0;
    this.loadedDetailTabs.clear();
    this.contactVisaStatus = '';
    this.contactPteStatus = '';
    this.isEditingStudentProfile = false;
    this.editingStudentProfileText = '';
    this.isSavingStudentProfile = false;
    this.detailActiveTab = initialTab;
    this.api.get(`/contacts/${contact.id}`).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.selectedContact = {
            ...res.data,
            tags: Array.isArray(res.data.tags) ? res.data.tags : JSON.parse(res.data.tags || '[]')
          };
          this.generateDummyData();
          // Load only counts upfront so all badges are visible immediately
          this.loadAcademicCounts(contact.id);
          // If opened directly with a specific non-profile tab, load only that tab's data
          if (initialTab && initialTab !== 'Profile') {
            this.loadTabData(initialTab, contact.id);
          }
        }
        this.detailLoading = false;
      },
      error: () => this.detailLoading = false
    });
  }

  generateDummyData() {
    this.dummyTimeline = [];
    this.dummyQuotations = [];
    this.dummyPOs = [];
    this.dummyNotes = [];
    this.dummyActivities = [];
    this.dummyHistory = [];
  }

  closeDetailPanel(navigateBack: boolean = true) {
    this.showDetailPanel = false;
    this.selectedContact = null;
    this.qualificationsCount = 0;
    this.experiencesCount = 0;
    this.tasksCount = 0;
    this.applicationsCount = 0;
    this.receiptsCount = 0;
    this.documentsCount = 0;
    this.loadedDetailTabs.clear();
    this.selectedContactApplications = [];
    this.selectedContactReceipts = [];
    this.selectedContactQualifications = [];
    this.selectedContactExperiences = [];
    this.visaHistoryList = [];
    this.contactVisaStatus = '';
    this.contactPteStatus = '';
    this.isEditingStudentProfile = false;
    this.editingStudentProfileText = '';
    this.isSavingStudentProfile = false;

    if (!navigateBack) return;

    let target = this.returnUrl;
    if (!target) {
      try {
        target = sessionStorage.getItem('contact_detail_return_url');
      } catch (e) {}
    }
    try {
      sessionStorage.removeItem('contact_detail_return_url');
    } catch (e) {}
    this.returnUrl = null;

    if (target && !target.startsWith('/contacts')) {
      this.router.navigateByUrl(target);
    }
  }

  // --- TAB NAVIGATION & ON-DEMAND LAZY LOADING ---
  selectDetailTab(tabName: string): void {
    this.detailActiveTab = tabName;
    if (this.selectedContact?.id) {
      this.loadTabData(tabName, this.selectedContact.id);
    }
  }

  loadTabData(tabName: string, contactId: number): void {
    if (this.loadedDetailTabs.has(tabName)) return;

    switch (tabName) {
      case 'Application':
        this.loadApplications(contactId);
        this.loadedDetailTabs.add(tabName);
        break;
      case 'Timeline':
        this.loadContactHistory(contactId);
        this.loadedDetailTabs.add(tabName);
        break;
      case 'Documents':
        this.loadDocuments(contactId);
        this.loadedDetailTabs.add(tabName);
        break;
      case 'Receipt':
        this.loadReceiptTypes();
        this.loadReceipts(contactId);
        this.loadedDetailTabs.add(tabName);
        break;
      case 'Visa':
        this.loadVisa(contactId);
        this.loadedDetailTabs.add(tabName);
        break;
      case 'Contact History':
        this.loadContactHistory(contactId);
        this.loadedDetailTabs.add(tabName);
        break;
      default:
        break;
    }
  }

  // --- APPLICATIONS LOGIC ---
  loadApplications(contactId: number) {
    this.loadingApplications = true;
    this.selectedContactApplications = [];
    this.appsService.getApplications(contactId).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.selectedContactApplications = res.data;
          this.applicationsCount = res.data.length;
        }
        this.loadingApplications = false;
      },
      error: () => {
        this.loadingApplications = false;
      }
    });
  }

  loadDocuments(contactId: number) {
    this.api.get(`/contacts/${contactId}/documents`).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.contactDocuments = res.data;
          this.documentsCount = res.data.length;
        }
      }
    });
  }

  deleteDocument(doc: any, event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!this.selectedContact || !doc) return;

    Swal.fire({
      title: 'Delete Document?',
      text: `Are you sure you want to delete "${doc.file_name}"? This action cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, delete it'
    }).then((result) => {
      if (result.isConfirmed) {
        this.api.delete(`/contacts/${this.selectedContact.id}/documents/${doc.id}`).subscribe({
          next: (res: any) => {
            if (res.success) {
              this.contactDocuments = this.contactDocuments.filter((d: any) => d.id !== doc.id);
              this.documentsCount = this.contactDocuments.length;
              this.showAction('Document deleted successfully');
            } else {
              Swal.fire('Error', res.message || 'Failed to delete document', 'error');
            }
          },
          error: (err: any) => {
            Swal.fire('Error', err.error?.message || 'Error deleting document', 'error');
          }
        });
      }
    });
  }

  loadContactHistory(contactId: number) {
    this.historyLoading = true;
    this.contactHistory = [];
    this.api.get(`/contacts/${contactId}/history`).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.contactHistory = res.data;
        }
        this.historyLoading = false;
      },
      error: () => {
        this.historyLoading = false;
      }
    });
  }

  openAddApplicationModal() {
    this.currentApplication = { contact_id: this.selectedContact.id, country: 'New Zealand', university: '', course: '', intake_id: '', year_id: '', status_id: '', description: '' };
    this.selectedCourseDetails = null;
    this.loadUniversities();
    this.showAddApplicationModal = true;
  }

  loadCourses() {
    this.courseService.getCourses().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.courses = res.data;
        }
      },
      error: (err) => console.error('Failed to load courses', err)
    });
  }

  loadUniversities() {
    this.settingsService.getUniversities().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.universities = res.data || [];
        }
      },
      error: (err: any) => console.error('Failed to load universities', err)
    });
  }

  onCourseSelect() {
    const course = this.courses.find(c => c.name === this.currentApplication.course);
    this.selectedCourseDetails = course || null;
  }


  // --- BULK IMPORT & EXPORT LOGIC ---
  
  exportContacts() {
    window.open(`${environment.apiUrl}/contacts/export?token=${localStorage.getItem('uc_token')}`, '_blank');
  }

  openBulkImportModal() {
    this.showImportDetailsView = true;
    this.selectedImportFile = null;
    this.totalFileLeads = 0;
    this.userAllocations = [];
    this.parsedLeadsPreview = [];
    this.globalImportSettings = {
      branch_id: '',
      department_id: '',
      status_id: '',
      enquiry_source_id: '',
      assigned_to: ''
    };
    this.showImportExportDropdown = false;
    
    // Fetch users for allocation
    this.api.get('/settings/team').subscribe({
      next: (res: any) => {
        if (res.success) {
          this.bulkImportUsers = res.data;
        }
      }
    });
  }

  closeBulkImportModal() {
    this.showImportDetailsView = false;
    this.selectedImportFile = null;
    this.totalFileLeads = 0;
    this.userAllocations = [];
    this.parsedLeadsPreview = [];
  }

  downloadExcelTemplate() {
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet([
      { 'Full Name': '', 'Mobile': '', 'Whatsapp': '', 'Email': '', 'Address': '', 'Remarks': '' }
    ]);
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Leads_Template');
    XLSX.writeFile(wb, 'lead_import_template.xlsx');
  }

  onBulkImportFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedImportFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);
        this.totalFileLeads = jsonData.length;
        this.parsedLeadsPreview = jsonData.slice(0, 5); // Preview first 5
      };
      reader.readAsArrayBuffer(file);
    }
  }

  addUserAllocation() {
    this.userAllocations.push({ userId: 0, userName: '', count: 0 });
  }
  
  removeUserAllocation(index: number) {
    this.userAllocations.splice(index, 1);
  }
  
  autoDistributeCounts() {
    if (this.userAllocations.length === 0 || this.totalFileLeads === 0) return;
    
    const baseCount = Math.floor(this.totalFileLeads / this.userAllocations.length);
    let remainder = this.totalFileLeads % this.userAllocations.length;
    
    this.userAllocations.forEach((alloc, i) => {
      alloc.count = baseCount + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder--;
    });
  }
  
  get totalAssignedLeads(): number {
    return this.userAllocations.reduce((sum, alloc) => sum + (alloc.count || 0), 0);
  }

  submitBulkImport() {
    if (!this.selectedImportFile) {
      Swal.fire('Error', 'Please select a file to import.', 'error');
      return;
    }
    
    if (this.totalAssignedLeads > this.totalFileLeads) {
      Swal.fire('Error', 'Total assigned leads cannot exceed the total leads in the file.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('file', this.selectedImportFile);
    
    // Append global settings
    formData.append('branch_id', this.globalImportSettings.branch_id);
    formData.append('department_id', this.globalImportSettings.department_id);
    formData.append('status_id', this.globalImportSettings.status_id);
    formData.append('enquiry_source_id', this.globalImportSettings.enquiry_source_id);
    if (this.globalImportSettings.assigned_to) {
      formData.append('assigned_to', this.globalImportSettings.assigned_to);
    }

    const validAllocations = this.userAllocations.filter(a => a.userId && a.count > 0);
    if (validAllocations.length > 0) {
      formData.append('assignments', JSON.stringify(validAllocations));
    }

    this.bulkImportLoading = true;
    this.api.post('/contacts/import', formData).subscribe({
      next: (res: any) => {
        this.bulkImportLoading = false;
        if (res.success) {
          Swal.fire('Success', res.message, 'success');
          this.closeBulkImportModal();
          this.loadContacts();
        } else {
          Swal.fire('Error', res.message, 'error');
        }
      },
      error: (err) => {
        this.bulkImportLoading = false;
        Swal.fire('Error', err.error?.message || 'Failed to import contacts.', 'error');

      }
    });
  }

  isUniversityInList(name: string): boolean {
    if (!name || !this.universities) return true;
    return this.universities.some(u => u.name && u.name.toLowerCase() === name.toLowerCase());
  }

  openEditApplicationModal(app: any) {
    this.currentApplication = { ...app, country: 'New Zealand' };
    const course = this.courses ? this.courses.find(c => c.name === this.currentApplication.course) : null;
    this.selectedCourseDetails = course || null;
    this.loadUniversities();
    this.showAddApplicationModal = true;
  }

  saveApplication() {
    this.currentApplication.country = 'New Zealand';
    if (!this.currentApplication.country || !this.currentApplication.university || !this.currentApplication.course) {
      Swal.fire('Error', 'Country, University, and Course are required.', 'error');
      return;
    }

    if (this.currentApplication.id) {
      this.appsService.updateApplication(this.currentApplication.id, this.currentApplication).subscribe({
        next: (res: any) => {
          if (res.success) {
            showImpressiveSuccess('Application updated');
            this.loadApplications(this.selectedContact.id);
            this.showAddApplicationModal = false;
          }
        },
        error: (err) => Swal.fire('Error', err.error.message || 'Error updating application', 'error')
      });
    } else {
      this.appsService.createApplication(this.currentApplication).subscribe({
        next: (res: any) => {
          if (res.success) {
            showImpressiveSuccess('Application created');
            this.loadApplications(this.selectedContact.id);
            this.showAddApplicationModal = false;
          }
        },
        error: (err) => Swal.fire('Error', err.error.message || 'Error creating application', 'error')
      });
    }
  }

  deleteApplication(id: number) {
    showConfirmDelete('Delete Application?', 'Are you sure you want to delete this application record? This action cannot be undone.').then((confirmed) => {
      if (confirmed) {
        this.appsService.deleteApplication(id).subscribe({
          next: (res: any) => {
            if (res.success) {
              showLeadDeletedSuccess('Application');
              this.loadApplications(this.selectedContact.id);
            }
          },
          error: (err) => showPremiumError('Error', err.error?.message || 'Error deleting application')
        });
      }
    });
  }

  updateApplicationStatus(app: any, statusId: number) {
    if (app.status_id === statusId) return;
    const updatedApp = { ...app, status_id: statusId };
    this.appsService.updateApplication(app.id, updatedApp).subscribe({
      next: (res: any) => {
        if (res.success) {
          showImpressiveSuccess('Status updated');
          this.loadApplications(this.selectedContact.id);
        }
      }
    });
  }

  openAppHistoryModal(applicationId: number) {
    this.applicationHistory = [];
    this.appsService.getApplicationHistory(applicationId).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.applicationHistory = res.data;
          this.showAppHistoryModal = true;
        }
      }
    });
  }

  // --- RECEIPTS LOGIC ---
  loadReceiptTypes() {
    this.receiptsService.getReceiptTypes().subscribe({
      next: (res: any) => {
        if (res.success) this.receiptTypes = res.data;
      }
    });
  }

  loadReceipts(contactId: number) {
    this.loadingReceipts = true;
    this.receiptsService.getContactReceipts(contactId).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.selectedContactReceipts = res.data;
          this.receiptsCount = res.data.length;
          this.totalReceiptAmount = res.totalAmount || 0;
        }
        this.loadingReceipts = false;
      },
      error: () => this.loadingReceipts = false
    });
  }

  openAddReceiptModal() {
    this.currentReceipt = {
      id: null,
      receipt_type_id: this.receiptTypes.length > 0 ? this.receiptTypes[0].id : '',
      receipt_type_name: '',
      amount: '',
      receipt_date: new Date().toISOString().split('T')[0],
      description: ''
    };
    this.showAddReceiptModal = true;
  }

  openEditReceiptModal(r: any) {
    let formattedDate = '';
    if (r.receipt_date) {
      try {
        const d = new Date(r.receipt_date);
        if (!isNaN(d.getTime())) {
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          formattedDate = `${year}-${month}-${day}`;
        }
      } catch (e) {
        formattedDate = String(r.receipt_date).split('T')[0];
      }
    }
    this.currentReceipt = {
      id: r.id,
      receipt_type_id: r.receipt_type_id || '',
      receipt_type_name: r.receipt_type_name || '',
      amount: r.amount,
      receipt_date: formattedDate || new Date().toISOString().split('T')[0],
      description: r.description || ''
    };
    this.showAddReceiptModal = true;
  }

  saveReceipt() {
    if (!this.currentReceipt.amount || Number(this.currentReceipt.amount) <= 0) {
      Swal.fire('Error', 'Please enter a valid receipt amount.', 'warning');
      return;
    }
    if (!this.currentReceipt.receipt_date) {
      Swal.fire('Error', 'Please select a date for the receipt.', 'warning');
      return;
    }

    const payload = {
      contact_id: this.selectedContact.id,
      receipt_type_id: this.currentReceipt.receipt_type_id || null,
      receipt_type_name: this.currentReceipt.receipt_type_name || null,
      amount: Number(this.currentReceipt.amount),
      receipt_date: this.currentReceipt.receipt_date,
      description: this.currentReceipt.description
    };

    if (this.currentReceipt.id) {
      this.receiptsService.updateReceipt(this.currentReceipt.id, payload).subscribe({
        next: (res: any) => {
          if (res.success) {
            showImpressiveSuccess('Receipt updated successfully');
            this.showAddReceiptModal = false;
            this.loadReceipts(this.selectedContact.id);
          }
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Error updating receipt', 'error')
      });
    } else {
      this.receiptsService.createReceipt(payload).subscribe({
        next: (res: any) => {
          if (res.success) {
            showImpressiveSuccess('Receipt added successfully');
            this.showAddReceiptModal = false;
            this.loadReceipts(this.selectedContact.id);
          }
        },
        error: (err) => Swal.fire('Error', err.error?.message || 'Error saving receipt', 'error')
      });
    }
  }

  deleteReceipt(id: number) {
    showConfirmDelete('Delete Receipt?', 'Are you sure you want to delete this receipt? This action cannot be undone.').then((confirmed) => {
      if (confirmed) {
        this.receiptsService.deleteReceipt(id).subscribe({
          next: (res: any) => {
            if (res.success) {
              showLeadDeletedSuccess('Receipt');
              this.loadReceipts(this.selectedContact.id);
            }
          },
          error: (err) => showPremiumError('Error', err.error?.message || 'Error deleting receipt')
        });
      }
    });
  }

  // --- LIGHTWEIGHT SUMMARY COUNTS (Replaces heavy GET on modal open) ---
  loadAcademicCounts(contactId: number) {
    this.qualService.getAcademicCounts(contactId).subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          this.qualificationsCount = res.data.qualifications_count || 0;
          this.experiencesCount = res.data.experiences_count || 0;
          this.tasksCount = res.data.tasks_count || 0;
          this.applicationsCount = res.data.applications_count || 0;
          this.receiptsCount = res.data.receipts_count || 0;
          this.documentsCount = res.data.documents_count || 0;
          if (res.data.visa_status) {
            this.contactVisaStatus = res.data.visa_status;
          }
          if (res.data.pte_status) {
            this.contactPteStatus = res.data.pte_status;
          }
        } else {
          this.qualificationsCount = 0;
          this.experiencesCount = 0;
          this.tasksCount = 0;
          this.applicationsCount = 0;
          this.receiptsCount = 0;
          this.documentsCount = 0;
        }
      },
      error: () => {
        this.qualificationsCount = 0;
        this.experiencesCount = 0;
        this.tasksCount = 0;
        this.applicationsCount = 0;
        this.receiptsCount = 0;
        this.documentsCount = 0;
      }
    });
  }

  // --- QUALIFICATIONS LOGIC ---
  loadQualifications(contactId?: number) {
    const id = contactId || this.selectedContact?.id;
    if (!id) {
      this.qualificationsCount = 0;
      return;
    }
    this.qualService.getQualifications(id).subscribe({
      next: (res: any) => {
        if (res.success && Array.isArray(res.data)) {
          this.qualificationsCount = res.data.length;
        } else {
          this.qualificationsCount = 0;
        }
      },
      error: () => {
        this.qualificationsCount = 0;
      }
    });
  }

  // --- WORK EXPERIENCES LOGIC ---
  loadExperiences(contactId?: number) {
    const id = contactId || this.selectedContact?.id;
    if (!id) {
      this.experiencesCount = 0;
      return;
    }
    this.workExpService.getWorkExperiences(id).subscribe({
      next: (res: any) => {
        if (res.success && Array.isArray(res.data)) {
          this.experiencesCount = res.data.length;
        } else {
          this.experiencesCount = 0;
        }
      },
      error: () => {
        this.experiencesCount = 0;
      }
    });
  }

  openAddQualificationModal() {
    this.currentQualification = {
      id: null,
      qualification: '',
      institution: '',
      completion_year: '',
      percentage_cgpa: '',
      backlogs: '0',
      study_gap: '',
      is_highest: 0,
      sort_order: 0
    };
    this.showAddQualificationModal = true;
  }

  openEditQualificationModal(q: any) {
    this.currentQualification = { ...q };
    this.showAddQualificationModal = true;
  }

  saveQualification() {
    if (!this.currentQualification.qualification || !this.currentQualification.institution) {
      Swal.fire('Validation Error', 'Please enter Qualification title and Institution.', 'warning');
      return;
    }

    if (this.currentQualification.is_highest) {
      this.selectedContactQualifications.forEach(item => item.is_highest = 0);
    }

    if (this.currentQualification.id) {
      const idx = this.selectedContactQualifications.findIndex(item => item.id === this.currentQualification.id);
      if (idx > -1) {
        this.selectedContactQualifications[idx] = { ...this.currentQualification };
      }
      showImpressiveSuccess('Qualification updated successfully');
    } else {
      const newEntry = {
        ...this.currentQualification,
        id: Date.now()
      };
      this.selectedContactQualifications.unshift(newEntry);
      showImpressiveSuccess('Qualification added successfully');
    }
    this.showAddQualificationModal = false;
  }

  deleteQualification(id: any) {
    showConfirmDelete('Delete Qualification?', 'Are you sure you want to remove this qualification record?').then((confirmed) => {
      if (confirmed) {
        this.selectedContactQualifications = this.selectedContactQualifications.filter(item => item.id !== id);
        showLeadDeletedSuccess('Qualification');
      }
    });
  }

  // --- VISA LOGIC ---
  loadVisa(contactId: number) {
    this.loadingVisa = true;
    this.visasService.getContactVisa(contactId).subscribe({
      next: (res: any) => {
        if (res.success) {
          if (res.data) {
            this.currentVisa = {
              ...res.data,
              visa_date: res.data.visa_date ? res.data.visa_date.split('T')[0] : new Date().toISOString().split('T')[0]
            };
          } else {
            this.currentVisa = {
              status: 'Submitted',
              visa_date: new Date().toISOString().split('T')[0],
              description: ''
            };
          }
          this.visaCounts = res.counts || { submitted_count: 0, approved_count: 0, total_history_count: 0 };
        }
        this.loadingVisa = false;
      },
      error: () => this.loadingVisa = false
    });
    this.loadVisaHistory(contactId);
  }

  loadVisaHistory(contactId: number, statusFilter: string = '') {
    this.loadingVisaHistory = true;
    this.selectedVisaHistoryFilter = statusFilter;
    this.visasService.getVisaHistory(contactId, statusFilter).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.visaHistoryList = res.data;
        }
        this.loadingVisaHistory = false;
      },
      error: () => this.loadingVisaHistory = false
    });
  }

  filterVisaHistory(status: string) {
    if (this.selectedVisaHistoryFilter === status) {
      this.loadVisaHistory(this.selectedContact.id, '');
    } else {
      this.loadVisaHistory(this.selectedContact.id, status);
    }
  }

  saveVisaRecord() {
    if (!this.selectedContact) return;

    const payload = {
      contact_id: this.selectedContact.id,
      status: this.currentVisa.status || 'Submitted',
      visa_date: this.currentVisa.visa_date || null,
      description: this.currentVisa.description || ''
    };

    this.visasService.saveVisa(payload).subscribe({
      next: (res: any) => {
        if (res.success) {
          showImpressiveSuccess('Visa details saved successfully');
          this.currentVisa = {
            ...res.data,
            visa_date: res.data.visa_date ? res.data.visa_date.split('T')[0] : new Date().toISOString().split('T')[0]
          };
          this.visaCounts = res.counts || this.visaCounts;
          this.loadVisaHistory(this.selectedContact.id, this.selectedVisaHistoryFilter);
        }
      },
      error: (err) => Swal.fire('Error', err.error?.message || 'Error updating visa', 'error')
    });
  }

  openEditFromDetail() {
    if (this.selectedContact) {
      const contact = this.selectedContact;
      this.closeDetailPanel(false);
      this.openEditModal(contact);
    }
  }

  goToChatFromDetail() {
    if (this.selectedContact) {
      const contact = this.selectedContact;
      this.closeDetailPanel(false);
      this.goToChat(contact);
    }
  }

  sendEmailFromDetail() {
    if (!this.selectedContact) return;
    const contact = this.selectedContact;
    if (!contact.email || !contact.email.trim() || contact.email.trim() === '—' || contact.email.trim() === '-') {
      showPremiumWarning('No Email Address', `${contact.name || 'This lead'} does not have a valid email address recorded. Please edit the lead to add an email address.`);
      return;
    }
    this.selectedContactIds.clear();
    this.selectedContactIds.add(contact.id);
    this.openBulkEmailModal();
  }

  // ── Leads Management ────────────────────────────────────────────────────────

  loadLeads(contactId: number) {
    this.api.get(`/contacts/${contactId}/leads`).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.selectedContactLeads = res.data;
        }
      }
    });
  }

  openAddLeadModal() {
    this.currentLead = {
      enquiry_for_id: '',
      status: 'New',
      loss_reason: '',
      assigned_to: '',
      follow_up_date: '',
      remark: '',
      branch: '',
      department: '',
      assign_type: 'auto'
    };
    this.showAddLeadModal = true;
  }

  openEditLeadModal(lead: any) {
    this.currentLead = { ...lead };
    if (this.currentLead.follow_up_date) {
      const dt = new Date(this.currentLead.follow_up_date);
      if (!isNaN(dt.getTime())) {
        const yyyy = dt.getFullYear();
        const mm = String(dt.getMonth() + 1).padStart(2, '0');
        const dd = String(dt.getDate()).padStart(2, '0');
        this.currentLead.follow_up_date = `${yyyy}-${mm}-${dd}`;
      }
    }
    
    // Resolve branch & department from assigned_to employee if it exists
    this.currentLead.branch = '';
    this.currentLead.department = '';
    this.currentLead.assign_type = 'auto';

    if (this.currentLead.assigned_to) {
      const emp = this.employees.find((e: any) => e.id === this.currentLead.assigned_to);
      if (emp) {
        this.currentLead.branch = emp.branch_name;
        this.currentLead.department = emp.department_name;
        this.currentLead.assign_type = 'employee';
      }
    }
    this.showAddLeadModal = true;
  }

  saveLead() {
    if (!this.currentLead.status) {
      Swal.fire('Error', 'Status is required.', 'error');
      return;
    }

    if (this.isTransferStatus(this.currentLead.status)) {
      if (!this.currentLead.branch || !this.currentLead.department || !this.currentLead.assigned_to) {
        Swal.fire('Error', 'Branch, Department, and Employee are required for this status.', 'error');
        return;
      }
    }

    const payload = { ...this.currentLead };

    if (!this.isFollowupStatus(payload.status)) {
      payload.follow_up_date = null;
    }

    if (this.isTransferStatus(payload.status)) {
      if (payload.assign_type === 'auto') {
        const emps = this.getFilteredEmployees(payload.branch, payload.department);
        payload.assigned_to = emps.length ? emps[0].id : null;
      }
    } else {
      payload.assigned_to = null;
      payload.remark = null;
    }

    if (payload.status !== 'Sales Loss') {
      payload.loss_reason = null;
    }

    if (payload.id) {
      this.api.put(`/leads/${payload.id}`, payload).subscribe({
        next: (res: any) => {
          if (res.success) {
            showLeadUpdatedSuccess('Lead updated successfully');
            this.loadLeads(this.selectedContact.id);
            this.showAddLeadModal = false;
          }
        },
        error: (err: any) => showPremiumError('Error', err.error?.message || 'Error updating lead')
      });
    } else {
      this.api.post(`/contacts/${this.selectedContact.id}/leads`, payload).subscribe({
        next: (res: any) => {
          if (res.success) {
            showLeadCreatedSuccess('Lead created successfully');
            this.loadLeads(this.selectedContact.id);
            this.showAddLeadModal = false;
          }
        },
        error: (err: any) => showPremiumError('Error', err.error?.message || 'Error creating lead')
      });
    }
  }

  deleteLead(id: number) {
    showConfirmDelete('Delete Lead Record?', 'Are you sure you want to delete this lead record? This action cannot be undone.').then((confirmed) => {
      if (confirmed) {
        this.api.delete(`/leads/${id}`).subscribe({
          next: (res: any) => {
            if (res.success) {
              showLeadDeletedSuccess('Lead record');
              this.loadLeads(this.selectedContact.id);
            }
          },
          error: (err: any) => showPremiumError('Delete Failed', err.error?.message || 'Failed to delete lead')
        });
      }
    });
  }

  // ── Modal Actions ──────────────────────────────────────────────────────────

  showHistoryModal = false;
  contactHistory: any[] = [];
  historyLoading = false;

  openHistoryModal(contact: any) {
    this.showHistoryModal = true;
    this.historyLoading = true;
    this.contactHistory = [];
    this.api.get(`/contacts/${contact.id}/history`).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.contactHistory = res.data;
        }
        this.historyLoading = false;
      },
      error: () => this.historyLoading = false
    });
  }

  closeHistoryModal() {
    this.showHistoryModal = false;
    this.contactHistory = [];
  }

  getFieldTypeIcon(fieldType: string): string {
    const icons: Record<string, string> = {
      text: 'bi-type',
      number: 'bi-123',
      dropdown: 'bi-chevron-down',
      date: 'bi-calendar3',
      dob: 'bi-cake2',
      email: 'bi-envelope',
      phone: 'bi-telephone',
      textarea: 'bi-textarea-t'
    };
    return icons[fieldType] || 'bi-type';
  }

  formatFieldValue(field: any): string {
    if (!field.value) return '—';
    if (field.field_type === 'dob' || field.field_type === 'date') {
      try {
        const d = new Date(field.value);
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      } catch { return field.value; }
    }
    return field.value;
  }

  // ── Add / Edit Modal ───────────────────────────────────────────────────────

  isChannelInList(name: string): boolean {
    if (!name || !this.channels) return false;
    return this.channels.some(c => c.name?.toLowerCase() === name.toLowerCase());
  }

  openAddModal() {
    this.editingContactId = null;
    this.loadChannels();
    this.selectedCountryCode = '+91';
    this.selectedSecondaryCountryCode = '+91';
    this.newContact = {
      name: '', phone: '', country_code: '+91', secondary_phone: '', secondary_country_code: '+91', email: '', address: '', student_basic_profile: '', company: '', enquiry_for_id: null,
      status: '', remark: '', follow_up_date: '',
      tags: 'lead', channel_preference: '', assigned_to: '',
      branch: '', department: '', assign_type: 'employee', assigned_employee: '', loss_reason: '',
      custom_field_values: {}
    };
    // Pre-init custom fields
    this.leadFields.forEach(f => {
      this.newContact.custom_field_values[f.id] = '';
    });
    this.activeCategoryTab = 'all';
    this.showModal = true;
  }

  openEditModal(contact: any) {
    this.editingContactId = contact.id;
    this.loadChannels();
    const tagsArray = Array.isArray(contact.tags) ? contact.tags : [];
    const parsedPrimary = this.extractPhoneAndCode(contact.phone, contact.country_code || '+91');
    this.selectedCountryCode = parsedPrimary.countryCode;

    const parsedSecondary = this.extractPhoneAndCode(contact.secondary_phone, contact.secondary_country_code || '+91');
    this.selectedSecondaryCountryCode = parsedSecondary.countryCode;

    this.newContact = {
      name: contact.name || '',
      phone: parsedPrimary.digits,
      country_code: parsedPrimary.countryCode,
      secondary_phone: parsedSecondary.digits,
      secondary_country_code: parsedSecondary.countryCode,
      email: contact.email || '',
      address: contact.address || '',
      student_basic_profile: contact.student_basic_profile || '',
      company: contact.company || '',
      enquiry_for_id: contact.enquiry_for_id || null,
      status: contact.status || '',
      remark: contact.remark || '',
      follow_up_date: this.extractLocalDateStr(contact.follow_up_date),
      tags: tagsArray.join(', '),
      channel_preference: contact.channel_preference || '',
      assigned_to: contact.assigned_to || '',
      branch: contact.branch || '',
      department: contact.department || '',
      assign_type: contact.assign_type || 'employee',
      assigned_employee: contact.assigned_employee || '',
      loss_reason: contact.loss_reason || '',
      custom_field_values: {}
    };

    // Populate custom field values from the detailed contact
    if (contact.custom_fields && Array.isArray(contact.custom_fields)) {
      contact.custom_fields.forEach((f: any) => {
        this.newContact.custom_field_values[f.field_id] = f.value || '';
      });
    } else {
      // If we don't have custom_fields yet, fetch them
      this.leadFields.forEach(f => {
        this.newContact.custom_field_values[f.id] = '';
      });
      this.api.get(`/contacts/${contact.id}`).subscribe({
        next: (res: any) => {
          if (res.success && res.data.custom_fields) {
            res.data.custom_fields.forEach((f: any) => {
              this.newContact.custom_field_values[f.field_id] = f.value || '';
            });
          }
        }
      });
    }

    this.activeCategoryTab = 'all';
    this.showModal = true;
  }

  closeLeadModal() {
    Swal.fire({
      title: 'Do you want to close this lead?',
      text: 'Any unsaved changes will be lost.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, Close',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b'
    }).then((result) => {
      if (result.isConfirmed) {
        this.showModal = false;
        this.editingContactId = null;
      }
    });
  }

  saveContact() {
    if (!this.newContact.name || !this.newContact.phone) {
      showPremiumWarning('Missing Fields', 'Name and Phone are required.');
      return;
    }

    if (!this.editingContactId) {
      if (!this.newContact.status) {
        showPremiumWarning('Missing Fields', 'Status is required.');
        return;
      }

      if (this.isTransferStatus(this.newContact.status)) {
        if (!this.newContact.branch || !this.newContact.department || !this.newContact.assigned_employee) {
          showPremiumWarning('Missing Fields', 'Branch, Department, and Employee are required for this status.');
          return;
        }
      }
    }

    // Phone cleaning & validation
    const numericPhone = this.validateAndCleanPhoneInput(
      this.newContact.phone,
      this.selectedCountryCode,
      'Phone number'
    );
    if (numericPhone === null) return;
    this.newContact.phone = numericPhone;
    this.newContact.country_code = this.selectedCountryCode;

    // Optional additional phone cleaning & validation
    const rawSecPhone = (this.newContact.secondary_phone || '').toString().trim();
    if (rawSecPhone) {
      const numericSecPhone = this.validateAndCleanPhoneInput(
        rawSecPhone,
        this.selectedSecondaryCountryCode,
        'Additional phone number'
      );
      if (numericSecPhone === null) return;
      if (numericSecPhone.slice(-10) === numericPhone.slice(-10)) {
        showPremiumWarning(
          'Duplicate Number',
          'Additional phone number cannot be the same as the primary phone number.'
        );
        return;
      }
      this.newContact.secondary_phone = numericSecPhone;
      this.newContact.secondary_country_code = this.selectedSecondaryCountryCode;
    } else {
      this.newContact.secondary_phone = null;
      this.newContact.secondary_country_code = this.selectedSecondaryCountryCode;
    }

    const selStatus = this.leadStatuses?.find((s: any) => s.name === this.newContact.status);
    if (selStatus) {
      this.newContact.status_id = selStatus.id;
      this.newContact.status_name = selStatus.name;
    }

    const selBranch = this.branches?.find((b: any) => b.name === this.newContact.branch);
    if (selBranch) {
      this.newContact.branch_id = selBranch.id;
      this.newContact.branch_name = selBranch.name;
    }

    const selDept = this.departments?.find((d: any) => d.name === this.newContact.department);
    if (selDept) {
      this.newContact.department_id = selDept.id;
      this.newContact.department_name = selDept.name;
    }

    if (this.newContact.assigned_employee) {
      const selEmp = this.employees?.find((e: any) => 
        e.name === this.newContact.assigned_employee || 
        String(e.id) === String(this.newContact.assigned_employee)
      );
      if (selEmp) {
        this.newContact.assigned_to = selEmp.id;
      }
    } else if (this.newContact.assign_type === 'auto') {
      this.newContact.assigned_to = null;
    }

    const isEditing = !!this.editingContactId;
    let payload: any;
    if (isEditing) {
      // Editing lead details: Only send editable lead details, do NOT touch status/follow-up
      payload = {
        name: this.newContact.name,
        phone: this.newContact.phone,
        country_code: this.newContact.country_code,
        secondary_phone: this.newContact.secondary_phone || null,
        secondary_country_code: this.newContact.secondary_country_code || '+91',
        email: this.newContact.email || null,
        tags: this.newContact.tags ? this.newContact.tags.split(',').map((t: string) => t.trim()).filter((t: string) => t) : [],
        channel_preference: this.newContact.channel_preference || null,
        enquiry_for_id: this.newContact.enquiry_for_id || null,
        address: this.newContact.address || null,
        student_basic_profile: this.newContact.student_basic_profile || null,
        custom_field_values: this.newContact.custom_field_values,
        is_follow_up: false
      };
    } else {
      payload = {
        ...this.newContact,
        student_basic_profile: this.newContact.student_basic_profile || null,
        follow_up_date: this.newContact.follow_up_date || null,
        tags: this.newContact.tags ? this.newContact.tags.split(',').map((t: string) => t.trim()).filter((t: string) => t) : [],
        custom_field_values: this.newContact.custom_field_values
      };
    }
    const leadName = this.newContact.name || 'Lead';

    const request = isEditing 
      ? this.api.put(`/contacts/${this.editingContactId}`, payload)
      : this.api.post('/contacts', payload);

    request.subscribe({
      next: (res: any) => {
        if (res.success) {
          if (this.selectedContact && this.editingContactId && this.selectedContact.id === this.editingContactId) {
            this.selectedContact.student_basic_profile = this.newContact.student_basic_profile;
            if (res.data) {
              this.selectedContact.phone = res.data.phone;
              this.selectedContact.country_code = res.data.country_code;
              this.selectedContact.secondary_phone = res.data.secondary_phone;
              this.selectedContact.secondary_country_code = res.data.secondary_country_code;
            }
          }
          this.loadContacts();
          this.loadTags();
          this.showModal = false;
          if (isEditing) {
            showLeadUpdatedSuccess(leadName);
          } else {
            showLeadCreatedSuccess(leadName);
          }
        }
      },
      error: (err: any) => {
        const isDuplicate = err.status === 409;
        showPremiumError(
          isDuplicate ? 'Duplicate Contact' : 'Failed to Save Lead',
          err.error?.message || 'Error saving contact'
        );
      }
    });
  }

  allowOnlyDigits(event: KeyboardEvent): boolean {
    // Allow copy/paste/select all shortcuts
    if (event.ctrlKey || event.metaKey) return true;
    const charCode = event.which ? event.which : event.keyCode;
    // Disallow non-numeric characters (0-9 only: charCodes 48-57)
    if (charCode < 48 || charCode > 57) {
      event.preventDefault();
      return false;
    }
    return true;
  }

  extractPhoneAndCode(rawPhone: any, fallbackCode: string = '+91'): { digits: string; countryCode: string } {
    let cleaned = (rawPhone || '').toString().replace(/\s+/g, '');
    let countryCode = fallbackCode || '+91';
    if (cleaned.startsWith('+')) {
      for (const cc of this.countryCodes) {
        if (cleaned.startsWith(cc.country_code)) {
          countryCode = cc.country_code;
          cleaned = cleaned.slice(cc.country_code.length);
          break;
        }
      }
    }
    return { digits: cleaned.replace(/\D/g, ''), countryCode };
  }

  validateAndCleanPhoneInput(rawValue: any, countryCode: string, label: string): string | null {
    const rawClean = (rawValue || '').toString().replace(/\s+/g, '');
    const numeric = rawClean.replace(/\D/g, '');
    if (countryCode === '+91') {
      if (numeric.length === 9) {
        showPremiumWarning(
          `Invalid ${label}`,
          `${label} contains only 9 digits. India (+91) requires a valid 10-digit mobile number.`
        );
        return null;
      }
      if (numeric.length !== 10) {
        showPremiumWarning(
          `Invalid ${label}`,
          `${label} must be exactly 10 digits for India (+91). You entered ${numeric.length} digits.`
        );
        return null;
      }
    } else {
      const expectedLen = this.getSelectedCountryLength(countryCode);
      if (expectedLen && numeric.length !== expectedLen) {
        showPremiumWarning(
          `Invalid ${label}`,
          `${label} must be ${expectedLen} digits for ${countryCode}. You entered ${numeric.length} digits.`
        );
        return null;
      } else if (numeric.length < 7 || numeric.length > 15) {
        showPremiumWarning(
          `Invalid ${label}`,
          `${label} must be between 7 and 15 digits.`
        );
        return null;
      }
    }
    return numeric;
  }

  onPhonePaste(event: ClipboardEvent, field: 'phone' | 'secondary_phone' = 'phone'): void {
    event.preventDefault();
    const clipboardData = event.clipboardData || (window as any).clipboardData;
    const pastedText = clipboardData ? clipboardData.getData('text') : '';
    this.handlePastedPhone(pastedText, field);
  }

  handlePastedPhone(rawText: string, field: 'phone' | 'secondary_phone' = 'phone'): void {
    if (!rawText) return;
    let cleaned = rawText.replace(/\s+/g, '').trim();
    const isSecondary = field === 'secondary_phone';
    let currentCode = isSecondary ? this.selectedSecondaryCountryCode : this.selectedCountryCode;

    if (cleaned.startsWith('+')) {
      for (const cc of this.countryCodes) {
        if (cleaned.startsWith(cc.country_code)) {
          currentCode = cc.country_code;
          if (isSecondary) {
            this.selectedSecondaryCountryCode = cc.country_code;
            this.newContact.secondary_country_code = cc.country_code;
          } else {
            this.selectedCountryCode = cc.country_code;
            this.newContact.country_code = cc.country_code;
          }
          cleaned = cleaned.slice(cc.country_code.length);
          break;
        }
      }
    }

    if (currentCode === '+91' && cleaned.startsWith('0') && cleaned.length === 11) {
      cleaned = cleaned.slice(1);
    }

    const digits = cleaned.replace(/\D/g, '');
    const maxLen = this.getSelectedCountryLength(currentCode);
    this.newContact[field] = maxLen ? digits.slice(0, maxLen) : digits;
  }

  onPhoneInput(event: any, field: 'phone' | 'secondary_phone' = 'phone'): void {
    const input = event.target as HTMLInputElement;
    let val = (input.value || '').replace(/\s+/g, '');
    const isSecondary = field === 'secondary_phone';
    let currentCode = isSecondary ? this.selectedSecondaryCountryCode : this.selectedCountryCode;

    if (val.startsWith('+')) {
      for (const cc of this.countryCodes) {
        if (val.startsWith(cc.country_code)) {
          currentCode = cc.country_code;
          if (isSecondary) {
            this.selectedSecondaryCountryCode = cc.country_code;
            this.newContact.secondary_country_code = cc.country_code;
          } else {
            this.selectedCountryCode = cc.country_code;
            this.newContact.country_code = cc.country_code;
          }
          val = val.slice(cc.country_code.length);
          break;
        }
      }
    }

    if (currentCode === '+91' && val.startsWith('0') && val.length === 11) {
      val = val.slice(1);
    }

    const digits = val.replace(/\D/g, '');
    const maxLen = this.getSelectedCountryLength(currentCode);
    this.newContact[field] = maxLen ? digits.slice(0, maxLen) : digits;
    input.value = this.newContact[field];
  }

  getSelectedCountryLength(countryCode: string = this.selectedCountryCode): number {
    const found = this.countryCodes.find(c => c.country_code === countryCode);
    return found?.phone_length || 10;
  }

  deleteContactFromDetail(id: number) {
    this.deleteContact(id);
  }

  deleteContact(id: number) {
    const found = this.contacts.find(c => c.id === id);
    const leadName = found?.name || 'this lead';

    showConfirmDelete(
      'Delete Lead?',
      `Are you sure you want to delete <strong>${leadName}</strong>? This action cannot be undone.`
    ).then((confirmed) => {
      if (confirmed) {
        this.api.delete(`/contacts/${id}`).subscribe({
          next: () => {
            // Remove it from the list immediately without requiring a page refresh
            this.contacts = this.contacts.filter(c => c.id !== id);
            this.totalContacts--;
            
            // Close detail panel if open
            if (this.selectedContact?.id === id) {
              this.closeDetailPanel();
            }

            showLeadDeletedSuccess(leadName);
          },
          error: (err: any) => {
            showPremiumError('Delete Failed', err.error?.message || 'Failed to delete lead');
          }
        });
      }
    });
  }



  goToChat(contact: any) {
    this.activeChatContact = contact;
    this.api.post('/conversations', { 
      contact_id: contact.id, 
      channel: contact.channel_preference || 'whatsapp' 
    }).subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          this.activeChatContactId = contact.id;
          this.activeChatConvoId = res.data.id;
          this.showChatModal = true;
        }
      },
      error: (err: any) => {
        this.activeChatContact = null;
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.error?.message || 'Error opening chat',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  closeChatModal() {
    this.showChatModal = false;
    const contact = this.activeChatContact;
    this.activeChatContact = null;
    if (contact) {
      this.openDetailPanel(contact);
    }
  }

  // ═══════════════════ QUICK STATUS MODAL ═══════════════════

  openQuickStatusModal(contact: any) {
    this.quickStatusContactId = contact.id;
    this.quickStatusContactName = contact.name;
    
    let parsedDate = '';
    if (contact.follow_up_date) {
      try {
        const d = new Date(contact.follow_up_date);
        if (!isNaN(d.getTime())) {
          parsedDate = d.toISOString().split('T')[0];
        }
      } catch (e) {
        // ignore invalid dates
      }
    }

    this.quickStatusData = {
      status: contact.status_name || contact.status || '',
      status_id: contact.status_id || null,
      status_name: contact.status_name || '',
      remark: '',
      remarks: '',
      follow_up_date: contact.follow_up_date ? (() => { const d = new Date(contact.follow_up_date); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })() : '',
      branch: contact.branch_name || contact.branch || '',
      branch_id: contact.branch_id || null,
      branch_name: contact.branch_name || '',
      department: contact.department_name || contact.department || '',
      department_id: contact.department_id || null,
      department_name: contact.department_name || '',
      assign_type: contact.assign_type || 'employee',
      assigned_employee: contact.assigned_to || contact.assigned_employee || '',
      loss_reason: contact.loss_reason || ''
    };
    this.showQuickStatusModal = true;
  }

  closeQuickStatusModal() {
    this.showQuickStatusModal = false;
    this.quickStatusContactId = null;
  }

  openContactDetailFromQuickStatus(id?: number) {
    const contactId = id || this.quickStatusContactId;
    this.closeQuickStatusModal();
    if (contactId) {
      const contact = this.contacts.find((c: any) => c.id === contactId);
      if (contact) {
        this.openDetailPanel(contact);
      }
    }
  }

  openContactHistoryFromQuickStatus() {
    const contactId = this.quickStatusContactId;
    this.closeQuickStatusModal();
    if (contactId) {
      const contact = this.contacts.find((c: any) => c.id === contactId);
      if (contact) {
        this.openHistoryModal(contact);
      }
    }
  }

  saveQuickStatus() {
    if (!this.quickStatusContactId) return;
    
    this.quickStatusLoading = true;
    
    const selStatus = this.leadStatuses?.find((s: any) => s.name === this.quickStatusData.status);
    if (selStatus) {
      this.quickStatusData.status_id = selStatus.id;
      this.quickStatusData.status_name = selStatus.name;
    }

    const selBranch = this.branches?.find((b: any) => b.name === this.quickStatusData.branch);
    if (selBranch) {
      this.quickStatusData.branch_id = selBranch.id;
      this.quickStatusData.branch_name = selBranch.name;
    } else {
      this.quickStatusData.branch_id = null;
      this.quickStatusData.branch_name = '';
    }

    const selDept = this.departments?.find((d: any) => d.name === this.quickStatusData.department);
    if (selDept) {
      this.quickStatusData.department_id = selDept.id;
      this.quickStatusData.department_name = selDept.name;
    } else {
      this.quickStatusData.department_id = null;
      this.quickStatusData.department_name = '';
    }

    let mappedAssignedTo = null;
    if (this.quickStatusData.assign_type === 'employee' && this.quickStatusData.assigned_employee) {
      const selEmp = this.employees?.find((e: any) => e.name === this.quickStatusData.assigned_employee);
      if (selEmp) {
        mappedAssignedTo = selEmp.id;
      }
    }

    // copy remark to remarks
    this.quickStatusData.remarks = this.quickStatusData.remark;

    let payload: any = { 
      ...this.quickStatusData,
      assigned_to: mappedAssignedTo
    };



    this.quickStatusLoading = true;

    // Support auto assign logic before saving
    let finalAssignedEmployee = this.quickStatusData.assigned_employee;
    if (this.isTransferStatus(this.quickStatusData.status) && this.quickStatusData.assign_type === 'auto') {
      const emps = this.getFilteredEmployees(this.quickStatusData.branch, this.quickStatusData.department);
      if (emps.length > 0) finalAssignedEmployee = emps[0].id;
    }

    const updateData: any = {
      status_id: this.quickStatusData.status_id,
      status_name: this.quickStatusData.status_name,
      remarks: this.quickStatusData.remark,
      follow_up_date: (this.isFollowupStatus(this.quickStatusData.status) && this.quickStatusData.follow_up_date) ? this.quickStatusData.follow_up_date : null,
      loss_reason: this.quickStatusData.status === 'Sales Loss' ? this.quickStatusData.loss_reason : null,
      is_follow_up: true
    };

    if (this.isTransferStatus(this.quickStatusData.status)) {
      if (this.quickStatusData.branch_id) {
        updateData.branch_id = this.quickStatusData.branch_id;
        updateData.branch_name = this.quickStatusData.branch_name;
      }
      if (this.quickStatusData.department_id) {
        updateData.department_id = this.quickStatusData.department_id;
        updateData.department_name = this.quickStatusData.department_name;
      }
      if (finalAssignedEmployee) {
        updateData.assigned_to = finalAssignedEmployee;
      }
    }

    this.api.put(`/contacts/${this.quickStatusContactId}`, updateData).subscribe({
      next: (res: any) => {
        this.quickStatusLoading = false;
        if (res.success) {
          const statusName = this.quickStatusData.status_name || this.quickStatusData.status || 'Updated';
          const leadName = this.quickStatusContactName || '';
          showStatusUpdatedSuccess(statusName, leadName);
          
          // Trigger gamification if status is a "success" state
          const gamifiedStatuses = ['sales won', 'converted', 'admitted', 'payment received', 'enrolled', 'visa approved'];
          if (this.quickStatusData.status_name && gamifiedStatuses.includes(this.quickStatusData.status_name.toLowerCase())) {
            this.animationService.triggerConversionSuccess();
          }

          this.closeQuickStatusModal();
          this.loadContacts();
        } else {
          showPremiumError('Update Failed', res.message || 'Failed to update status');
        }
      },
      error: () => {
        this.quickStatusLoading = false;
        showPremiumError('Update Failed', 'Failed to update status');
      }
    });
  }

  // ═══════════════════ CALENDAR VIEW ═══════════════════

  toggleViewMode() {
    this.viewMode = this.viewMode === 'list' ? 'calendar' : 'list';
    if (this.viewMode === 'calendar') {
      this.calendarCurrentDate = new Date();
      this.loadCalendarData(true);
    }
  }

  setViewMode(mode: 'list' | 'calendar') {
    if (this.viewMode === mode) return;
    this.viewMode = mode;
    if (this.viewMode === 'calendar') {
      this.calendarCurrentDate = new Date();
      this.loadCalendarData(true);
    }
  }

  getCalendarMonthTotal(): number {
    if (!this.calendarWeeks || this.calendarWeeks.length === 0) return 0;
    return this.calendarWeeks.reduce((total, week) => {
      return total + week.reduce((wTotal: number, day: any) => {
        return wTotal + (day.isCurrentMonth ? (day.count || 0) : 0);
      }, 0);
    }, 0);
  }

  hasActiveFilters(): boolean {
    return !!(this.searchQuery || this.activeChannel || this.activeStatus || this.activeAgent || this.activeTag || this.activeEnquiryFor || !this.transferredOnly || this.filterWithApplications || this.activeAppStatusFilter || this.activeFollowupPreset || this.activeFollowupDate || this.activeFollowupFrom || this.activeFollowupTo);
  }

  resetAllFilters() {
    this.searchQuery = '';
    this.activeChannel = '';
    this.activeStatus = '';
    this.activeAgent = '';
    this.filterAgentBranch = '';
    this.filterAgentDepartment = '';
    this.activeTag = '';
    this.activeEnquiryFor = '';
    this.activeFollowupPreset = '';
    this.activeFollowupDate = '';
    this.customFollowupDate = '';
    this.activeFollowupFrom = '';
    this.activeFollowupTo = '';
    this.customFollowupFrom = '';
    this.customFollowupTo = '';
    this.followupDateLabel = '';
    this.transferredOnly = true;
    this.filterWithApplications = false;
    this.activeAppStatusFilter = '';
    this.activeReceiptTypeFilter = '';
    this.currentPage = 1;
    this.applyFilters();
  }

  setFollowupPreset(preset: string, label: string) {
    this.activeFollowupPreset = preset;
    this.activeFollowupDate = '';
    this.customFollowupDate = '';
    this.activeFollowupFrom = '';
    this.activeFollowupTo = '';
    this.customFollowupFrom = '';
    this.customFollowupTo = '';
    this.followupDateLabel = label;
    this.isFollowupDateDropdownOpen = false;
    this.applyFilters();
  }

  onCustomFollowupDateChange() {
    if (this.customFollowupDate) {
      this.activeFollowupDate = this.customFollowupDate;
      this.activeFollowupPreset = '';
      this.activeFollowupFrom = '';
      this.activeFollowupTo = '';
      this.customFollowupFrom = '';
      this.customFollowupTo = '';
      this.followupDateLabel = this.formatShortDate(this.customFollowupDate);
    } else {
      this.activeFollowupDate = '';
      this.followupDateLabel = '';
    }
    this.isFollowupDateDropdownOpen = false;
    this.applyFilters();
  }

  applyFollowupDateRange() {
    let from = this.customFollowupFrom;
    let to = this.customFollowupTo;
    if (!from && !to) {
      this.clearFollowupDateFilter();
      return;
    }
    if (from && to && from > to) {
      [from, to] = [to, from];
      this.customFollowupFrom = from;
      this.customFollowupTo = to;
    }
    this.activeFollowupPreset = '';
    this.activeFollowupDate = '';
    this.customFollowupDate = '';
    this.activeFollowupFrom = from;
    this.activeFollowupTo = to;

    if (from && to) {
      this.followupDateLabel = `${this.formatShortDate(from)} - ${this.formatShortDate(to)}`;
    } else if (from) {
      this.followupDateLabel = `From ${this.formatShortDate(from)}`;
    } else {
      this.followupDateLabel = `Until ${this.formatShortDate(to)}`;
    }
    this.isFollowupDateDropdownOpen = false;
    this.applyFilters();
  }

  private formatShortDate(dateStr: string): string {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  }

  clearFollowupDateFilter(event?: Event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    this.activeFollowupPreset = '';
    this.activeFollowupDate = '';
    this.customFollowupDate = '';
    this.activeFollowupFrom = '';
    this.activeFollowupTo = '';
    this.customFollowupFrom = '';
    this.customFollowupTo = '';
    this.followupDateLabel = '';
    this.isFollowupDateDropdownOpen = false;
    this.applyFilters();
  }

  getSelectedEnquiryForName(): string {
    if (!this.activeEnquiryFor) return '';
    const found = this.enquiryFors.find(e => String(e.id) === String(this.activeEnquiryFor) || (e.name && e.name.toLowerCase() === this.activeEnquiryFor.toLowerCase()));
    return found ? found.name : this.activeEnquiryFor;
  }

  prevCalendarMonth() {
    this.calendarCurrentDate = new Date(this.calendarCurrentDate.getFullYear(), this.calendarCurrentDate.getMonth() - 1, 1);
    this.loadCalendarData(false);
  }

  nextCalendarMonth() {
    this.calendarCurrentDate = new Date(this.calendarCurrentDate.getFullYear(), this.calendarCurrentDate.getMonth() + 1, 1);
    this.loadCalendarData(false);
  }

  loadCalendarData(autoOpenToday: boolean = false) {
    this.calendarLoading = true;

    // Calculate the start and end date of the currently viewed calendar month
    const year = this.calendarCurrentDate.getFullYear();
    const month = this.calendarCurrentDate.getMonth();
    const lastDay = new Date(year, month + 1, 0);

    const fromDateStr = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const toDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;

    const params: any = {
      ...this.getCommonFilterParams(),
      followup_from: fromDateStr,
      followup_to: toDateStr
    };
    // Remove global limit 5000 and single-date filters so month range is strictly loaded
    delete params.limit;
    if (params.followup_preset) delete params.followup_preset;
    if (params.followup_date) delete params.followup_date;

    this.api.get('/contacts', params).subscribe({
      next: (res: any) => {
        this.calendarAllLeads = res.data || [];
        this.generateCalendarWeeks();
        this.calendarLoading = false;
      },
      error: () => {
        this.calendarLoading = false;
        Swal.fire('Error', 'Failed to load calendar data', 'error');
      }
    });
  }

  extractLocalDateStr(val: any): string {
    if (!val) return '';
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
      return val.trim();
    }
    const d = new Date(val);
    if (isNaN(d.getTime())) {
      if (typeof val === 'string') {
        const m = val.match(/^\d{4}-\d{2}-\d{2}/);
        if (m) return m[0];
      }
      return '';
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  generateCalendarWeeks() {
    const year = this.calendarCurrentDate.getFullYear();
    const month = this.calendarCurrentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    let currentDay = new Date(year, month, 1 - firstDay.getDay());
    this.calendarWeeks = [];
    
    const today = new Date();
    const todayY = today.getFullYear();
    const todayM = today.getMonth();
    const todayD = today.getDate();
    
    while (currentDay <= lastDay || currentDay.getDay() !== 0) {
      if (currentDay.getDay() === 0) {
        this.calendarWeeks.push([]);
      }
      
      const y = currentDay.getFullYear();
      const m = String(currentDay.getMonth() + 1).padStart(2, '0');
      const d = String(currentDay.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${d}`;
      const leadsOnDay = this.calendarAllLeads.filter(l => {
        const targetDate = l.follow_up_date || l.created_at;
        return this.extractLocalDateStr(targetDate) === dateStr;
      });
      
      this.calendarWeeks[this.calendarWeeks.length - 1].push({
        date: new Date(currentDay),
        isCurrentMonth: currentDay.getMonth() === month,
        isToday: (y === todayY && currentDay.getMonth() === todayM && currentDay.getDate() === todayD),
        leads: leadsOnDay,
        count: leadsOnDay.length
      });
      
      currentDay.setDate(currentDay.getDate() + 1);
    }
  }

  goToToday() {
    this.calendarCurrentDate = new Date();
    this.loadCalendarData(false);
  }

  openDailyLeadsModal(day: any) {
    if (!day) return;
    this.selectedDailyDate = day.date;
    this.selectedDailyLeads = day.leads || [];
    this.showDailyLeadsModal = true;
  }

  closeDailyLeadsModal() {
    this.showDailyLeadsModal = false;
    this.selectedDailyDate = null;
    this.selectedDailyLeads = [];
  }

  // Bulk Email State
  showBulkEmailModal = false;
  bulkEmailLoadingPreview = false;
  bulkEmailSending = false;
  showInvalidEmailDetails = false;
  bulkEmailSubject = "{{first_name}}, let's discuss your next career step!";
  bulkEmailBody = `Hi {{first_name}},

We are excited to connect with you!

Whether you're looking to upskill, explore new certifications, or kickstart your career with our hands-on industry programs, our team is here to support you at every milestone.

We invite you to schedule a free 1-on-1 counseling session with one of our academic mentors this week to map out the best path forward for your goals.

If you're interested, simply reply to this email with "YES" or share your preferred call time.

Best regards,
Student Admissions & Relations
Trackbox CRM Team`;
  emailTemplates: any[] = [];
  selectedTemplateId: any = '';
  bulkEmailAttachments: Array<{ name: string; content: string; size: number; type: string }> = [];
  bulkEmailPreview: any = {
    totalMatched: 0,
    validCount: 0,
    invalidCount: 0,
    missingCount: 0,
    validRecipients: [],
    invalidRecipients: [],
    missingRecipients: []
  };

  // Live Bulk Email Result Tracking State
  bulkEmailCampaignId: string | null = null;
  bulkEmailResultsView = false;
  bulkEmailResults: any[] = [];
  bulkEmailRefreshing = false;
  bulkEmailRefreshTimer: any = null;

  initEmailStatusSocket() {
    this.socketService.connect();
    const stored = localStorage.getItem('uc_user');
    const user = stored ? JSON.parse(stored) : null;
    const bizId = user?.business_id || user?.businessId;
    if (bizId) {
      this.socketService.joinBusiness(bizId);
    }
    this.socketService.on('email_status_updated').subscribe((data: any) => {
      console.log('[Socket] email_status_updated received:', data);
      if (this.bulkEmailResults && this.bulkEmailResults.length > 0) {
        const found = this.bulkEmailResults.find(r => 
          (data.messageId && r.messageId && r.messageId.includes(data.messageId)) ||
          (data.contactId && String(r.contactId) === String(data.contactId)) ||
          (data.email && r.email?.toLowerCase() === data.email?.toLowerCase())
        );
        if (found) {
          found.status = data.status || found.status;
          if (data.reason) found.reason = data.reason;
        }
      }
    });
  }

  initWhatsappUnreadSocket() {
    this.socketService.connect();
    this.socketService.on('whatsapp_unread_changed').subscribe((data: any) => {
      if (!data) return;
      const contactId = data.contactId;
      const hasUnread = data.has_unread_wa === 1 || data.has_unread_wa === true;
      if (this.contacts && this.contacts.length > 0) {
        const found = this.contacts.find(c => String(c.id) === String(contactId));
        if (found) {
          found.has_unread_wa = hasUnread ? 1 : 0;
        }
      }
      if (this.selectedContact && String(this.selectedContact.id) === String(contactId)) {
        this.selectedContact.has_unread_wa = hasUnread ? 1 : 0;
      }
    });
  }

  openWaMessages(contact: any, event?: Event) {
    if (event) event.stopPropagation();
    this.selectedWaContact = contact;
    this.isWaMsgModalOpen = true;
  }

  closeWaMessages() {
    this.isWaMsgModalOpen = false;
    this.selectedWaContact = null;
  }

  onWaMsgMarkedRead(contactId: number) {
    if (this.contacts) {
      const found = this.contacts.find(c => String(c.id) === String(contactId));
      if (found) {
        found.has_unread_wa = 0;
      }
    }
    if (this.selectedContact && String(this.selectedContact.id) === String(contactId)) {
      this.selectedContact.has_unread_wa = 0;
    }
  }

  loadEmailTemplates() {
    this.api.get('/templates').subscribe({
      next: (res: any) => {
        if (res.success && Array.isArray(res.data)) {
          this.emailTemplates = res.data;
        }
      },
      error: (err: any) => console.error('Failed to load email templates', err)
    });
  }

  onEmailTemplateSelected(event: any) {
    const templateId = event.target.value;
    this.selectedTemplateId = templateId;
    if (!templateId) return;

    const found = this.emailTemplates.find(t => String(t.id) === String(templateId));
    if (found) {
      if (found.name) {
        this.bulkEmailSubject = found.name;
      }
      if (found.body) {
        this.bulkEmailBody = found.body;
      }
    }
  }

  openBulkEmailModal() {
    if (this.bulkEmailLoadingPreview) return;
    this.bulkEmailResultsView = false;
    this.bulkEmailCampaignId = null;
    this.bulkEmailResults = [];
    this.showBulkEmailModal = true;
    this.showInvalidEmailDetails = false;
    this.bulkEmailAttachments = [];
    this.bulkEmailSubject = "{{first_name}}, let's discuss your next career step!";
    this.bulkEmailBody = `Hi {{first_name}},

We are excited to connect with you!

Whether you're looking to upskill, explore new certifications, or kickstart your career with our hands-on industry programs, our team is here to support you at every milestone.

We invite you to schedule a free 1-on-1 counseling session with one of our academic mentors this week to map out the best path forward for your goals.

If you're interested, simply reply to this email with "YES" or share your preferred call time.

Best regards,
Student Admissions & Relations
Trackbox CRM Team`;
    this.selectedTemplateId = '';
    this.loadEmailTemplates();
    this.fetchBulkEmailPreview();
  }

  closeBulkEmailModal() {
    if (this.bulkEmailSending) return;
    if (this.bulkEmailRefreshTimer) {
      clearTimeout(this.bulkEmailRefreshTimer);
      this.bulkEmailRefreshTimer = null;
    }
    this.showBulkEmailModal = false;
    this.showInvalidEmailDetails = false;
    this.bulkEmailResultsView = false;
  }

  toggleInvalidEmailDetails() {
    this.showInvalidEmailDetails = !this.showInvalidEmailDetails;
  }

  getLivePreviewRecipientName(): string {
    if (this.bulkEmailPreview?.validRecipients && this.bulkEmailPreview.validRecipients.length > 0) {
      return this.bulkEmailPreview.validRecipients[0].name || 'Recipient';
    }
    return 'Recipient';
  }

  getLivePreviewRecipientEmail(): string {
    if (this.bulkEmailPreview?.validRecipients && this.bulkEmailPreview.validRecipients.length > 0) {
      return this.bulkEmailPreview.validRecipients[0].email || 'lead@example.com';
    }
    return 'lead@example.com';
  }

  getLivePreviewSubject(): string {
    if (!this.bulkEmailSubject) return 'No subject entered';
    const name = this.getLivePreviewRecipientName();
    const firstName = name.split(' ')[0] || name;
    return this.bulkEmailSubject
      .replace(/\{\{first_name\}\}/gi, firstName)
      .replace(/\{\{name\}\}/gi, name);
  }

  getLivePreviewBody(): string {
    if (!this.bulkEmailBody) return 'Type your message to see the live preview...';
    const name = this.getLivePreviewRecipientName();
    const firstName = name.split(' ')[0] || name;
    return this.bulkEmailBody
      .replace(/\{\{first_name\}\}/gi, firstName)
      .replace(/\{\{name\}\}/gi, name);
  }

  insertVariableTag(tag: string) {
    if (!this.bulkEmailBody) {
      this.bulkEmailBody = tag;
    } else {
      this.bulkEmailBody += ' ' + tag;
    }
  }

  onBulkEmailFilesSelected(event: any): void {
    const files: FileList = event.target?.files;
    if (!files || files.length === 0) return;

    const maxFileSize = 10 * 1024 * 1024;
    const maxTotalSize = 12 * 1024 * 1024;

    let currentTotalSize = this.bulkEmailAttachments.reduce((sum, a) => sum + (a.size || 0), 0);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      if (file.size > maxFileSize) {
        Swal.fire('File Too Large', `"${file.name}" exceeds the 10MB limit. Please attach a smaller file.`, 'warning');
        continue;
      }

      if (currentTotalSize + file.size > maxTotalSize) {
        Swal.fire('Total Size Exceeded', `Total attachments cannot exceed 12MB. "${file.name}" was not added.`, 'warning');
        break;
      }

      if (this.bulkEmailAttachments.some(a => a.name === file.name)) {
        continue;
      }

      currentTotalSize += file.size;

      const reader = new FileReader();
      reader.onload = () => {
        const resultStr = reader.result as string;
        const base64Data = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;

        this.bulkEmailAttachments.push({
          name: file.name,
          content: base64Data,
          size: file.size,
          type: file.type || 'application/octet-stream'
        });
      };
      reader.readAsDataURL(file);
    }

    event.target.value = '';
  }

  removeBulkEmailAttachment(index: number): void {
    if (index >= 0 && index < this.bulkEmailAttachments.length) {
      this.bulkEmailAttachments.splice(index, 1);
    }
  }

  clearAllBulkEmailAttachments(): void {
    this.bulkEmailAttachments = [];
  }

  formatBulkEmailFileSize(bytes: number): string {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  getTotalBulkEmailAttachmentSize(): string {
    const totalBytes = this.bulkEmailAttachments.reduce((sum, a) => sum + (a.size || 0), 0);
    return this.formatBulkEmailFileSize(totalBytes);
  }

  getBulkEmailAttachmentTypeClass(filename: string): string {
    const ext = (filename || '').split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext || '')) return 'type-image';
    if (ext === 'pdf') return 'type-pdf';
    if (['doc', 'docx', 'txt', 'rtf'].includes(ext || '')) return 'type-doc';
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return 'type-sheet';
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext || '')) return 'type-zip';
    return 'type-generic';
  }

  getBulkEmailAttachmentBootstrapIcon(filename: string): string {
    const ext = (filename || '').split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext || '')) return 'bi-file-earmark-image-fill';
    if (ext === 'pdf') return 'bi-file-earmark-pdf-fill';
    if (['doc', 'docx'].includes(ext || '')) return 'bi-file-earmark-word-fill';
    if (['xls', 'xlsx', 'csv'].includes(ext || '')) return 'bi-file-earmark-excel-fill';
    if (ext === 'txt') return 'bi-file-earmark-text-fill';
    if (['zip', 'rar', '7z'].includes(ext || '')) return 'bi-file-earmark-zip-fill';
    return 'bi-paperclip';
  }

  getCleanTemplateName(name: string): string {
    if (!name) return 'Template';
    let clean = name.replace(/\{\{[^}]+\}\},?\s*/gi, '').trim();
    if (!clean) clean = name;
    return clean.length > 32 ? clean.slice(0, 32) + '...' : clean;
  }

  fetchBulkEmailPreview() {
    if (this.bulkEmailLoadingPreview) return;
    this.bulkEmailLoadingPreview = true;
    const filterPayload: any = {
      channel: this.activeChannel || null,
      status: this.activeStatus || null,
      tag: this.activeTag || null,
      search: this.searchQuery ? this.searchQuery.trim() : null,
      agent: this.activeAgent || null,
      transferred_only: this.transferredOnly ? 'true' : 'false'
    };

    if (this.selectedContactIds.size > 0) {
      filterPayload.selected_contact_ids = Array.from(this.selectedContactIds);
    }

    this.api.post('/contacts/preview-bulk-email', filterPayload).subscribe({
      next: (res: any) => {
        this.bulkEmailLoadingPreview = false;
        if (res.success && res.data) {
          this.bulkEmailPreview = {
            ...res.data,
            validRecipients: res.data.validRecipients || [],
            invalidRecipients: res.data.invalidRecipients || [],
            missingRecipients: res.data.missingRecipients || []
          };
        }
      },
      error: (err: any) => {
        this.bulkEmailLoadingPreview = false;
        Swal.fire('Error', err.error?.message || 'Failed to fetch email recipient preview', 'error');
      }
    });
  }

  sendBulkEmailViaBrevo() {
    console.log('[sendBulkEmailViaBrevo] Initiated:', {
      subject: this.bulkEmailSubject,
      subjectTrimmedLength: this.bulkEmailSubject?.trim()?.length,
      bodyLength: this.bulkEmailBody?.length,
      bodyTrimmedLength: this.bulkEmailBody?.trim()?.length,
      validCount: this.bulkEmailPreview?.validCount,
      selectedContactIdsCount: this.selectedContactIds.size,
      bulkEmailSending: this.bulkEmailSending,
      bulkEmailLoadingPreview: this.bulkEmailLoadingPreview
    });

    if (!this.bulkEmailSubject.trim()) {
      console.warn('[sendBulkEmailViaBrevo] Validation failed: Subject Required');
      Swal.fire('Subject Required', 'Please enter an email subject line before sending.', 'warning');
      return;
    }
    if (!this.bulkEmailBody.trim()) {
      console.warn('[sendBulkEmailViaBrevo] Validation failed: Message Body Required');
      Swal.fire('Message Required', 'Please enter your email message body before sending.', 'warning');
      return;
    }
    if (this.bulkEmailPreview.validCount === 0) {
      console.warn('[sendBulkEmailViaBrevo] Validation failed: No Valid Recipients (validCount is 0)');
      Swal.fire('No Valid Recipients', 'There are no recipients with valid email addresses matching the selected filters/leads.', 'info');
      return;
    }

    const targetDesc = this.selectedContactIds.size > 0 
      ? `<strong>${this.selectedContactIds.size} individually selected leads</strong> (${this.bulkEmailPreview.validCount} valid email addresses)`
      : `<strong>${this.bulkEmailPreview.validCount} filtered leads</strong> with valid email addresses`;

    const attachmentSummaryHtml = this.bulkEmailAttachments.length > 0
      ? `<div style="margin-top: 8px; padding: 6px 10px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; font-size: 0.85rem; color: #1e40af;">
           📎 <strong>${this.bulkEmailAttachments.length} Attachment${this.bulkEmailAttachments.length > 1 ? 's' : ''}:</strong> ${this.bulkEmailAttachments.map(a => a.name).join(', ')} (${this.getTotalBulkEmailAttachmentSize()})
         </div>`
      : '';

    Swal.fire({
      title: 'Confirm Bulk Email Dispatch',
      html: `
        <div style="text-align: left; font-size: 0.95rem;">
          <p>You are about to dispatch personalized emails via Brevo to ${targetDesc}.</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-top: 10px;">
            <div><strong>Subject:</strong> ${this.bulkEmailSubject}</div>
            <div style="margin-top: 4px; color: #64748b; font-size: 0.85rem;">Sender: sreelakshmichoicecampaigns8@gmail.com</div>
            ${attachmentSummaryHtml}
          </div>
          <p style="margin-top: 12px; font-size: 0.85rem; color: #059669;">
            <i class="bi bi-shield-check me-1"></i> Each email will be logged in the lead's timeline with real Brevo delivery tracking.
          </p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: `Send to ${this.bulkEmailPreview.validCount} Recipients`,
      confirmButtonColor: '#4f46e5',
      cancelButtonText: 'Cancel'
    }).then((result) => {
      console.log('[sendBulkEmailViaBrevo] Swal.fire confirmation result:', result);

      if (result.isConfirmed) {
        this.bulkEmailSending = true;
        const sendPayload: any = {
          channel: this.activeChannel || null,
          status: this.activeStatus || null,
          tag: this.activeTag || null,
          search: this.searchQuery ? this.searchQuery.trim() : null,
          agent: this.activeAgent || null,
          transferred_only: this.transferredOnly ? 'true' : 'false',
          subject: this.bulkEmailSubject.trim(),
          body: this.bulkEmailBody.trim(),
          template_id: this.selectedTemplateId || null,
          attachments: this.bulkEmailAttachments.map(a => ({
            name: a.name,
            content: a.content,
            size: a.size,
            type: a.type
          }))
        };

        if (this.selectedContactIds.size > 0) {
          sendPayload.selected_contact_ids = Array.from(this.selectedContactIds);
        }

        console.log('[sendBulkEmailViaBrevo] Dispatching POST /contacts/send-bulk-email with payload:', sendPayload);

        this.api.post('/contacts/send-bulk-email', sendPayload).subscribe({
          next: (res: any) => {
            console.log('[sendBulkEmailViaBrevo] API Response received (next):', res);
            this.bulkEmailSending = false;
            if (res.success) {
              this.closeBulkEmailModal();
              this.clearSelection();

              Swal.fire({
                title: 'Success!',
                text: 'Email sent successfully',
                icon: 'success',
                confirmButtonColor: '#4f46e5',
                timer: 3000,
                timerProgressBar: true
              });
            } else {
              const errorMessage = res.message || 'Unable to send email.';
              console.warn('[sendBulkEmailViaBrevo] Response indicated unsuccess:', res);
              Swal.fire('Failed to Send', errorMessage, 'warning');
            }
          },
          error: (err: any) => {
            console.error('[sendBulkEmailViaBrevo] API Error callback (error):', err);
            this.bulkEmailSending = false;
            const apiMessage = err.error?.message || err.message || 'Failed to send email.';
            Swal.fire('Send Failed', apiMessage, 'error');
          }
        });
      } else {
        console.log('[sendBulkEmailViaBrevo] User cancelled or dismissed confirmation dialog');
      }
    });
  }

  refreshEmailStatusFromBrevo() {
    if (!this.bulkEmailCampaignId || this.bulkEmailRefreshing) return;
    this.bulkEmailRefreshing = true;

    this.api.post('/contacts/email-status/refresh', { campaign_id: this.bulkEmailCampaignId }).subscribe({
      next: (res: any) => {
        this.bulkEmailRefreshing = false;
        if (res.success && res.data?.updatedRows) {
          const updated = res.data.updatedRows;
          updated.forEach((u: any) => {
            const found = this.bulkEmailResults.find(r => 
              (u.id && r.id === u.id) ||
              (u.contactId && String(r.contactId) === String(u.contactId)) ||
              (u.email && r.email?.toLowerCase() === u.email?.toLowerCase())
            );
            if (found) {
              found.status = u.status;
              found.reason = u.reason;
              found.deliveredAt = u.deliveredAt;
              found.openedAt = u.openedAt;
            }
          });
        }
      },
      error: (err: any) => {
        this.bulkEmailRefreshing = false;
        console.error('Failed to refresh status from Brevo', err);
      }
    });
  }

  getStatusBadgeClass(status: string): string {
    const s = (status || '').toLowerCase();
    switch (s) {
      case 'delivered': return 'bg-success text-white';
      case 'opened':
      case 'clicked': return 'bg-primary text-white';
      case 'queued': return 'bg-secondary text-white';
      case 'deferred':
      case 'soft_bounce': return 'bg-warning text-dark';
      case 'hard_bounce':
      case 'blocked':
      case 'spam':
      case 'invalid_email':
      case 'failed': return 'bg-danger text-white';
      default: return 'bg-light text-dark border';
    }
  }

  getDeliverySummaryText(): string {
    if (!this.bulkEmailResults || this.bulkEmailResults.length === 0) return '';
    const counts: any = {};
    this.bulkEmailResults.forEach(r => {
      const st = r.status || 'queued';
      counts[st] = (counts[st] || 0) + 1;
    });

    const parts = [];
    if (counts['delivered']) parts.push(`${counts['delivered']} delivered`);
    if (counts['opened']) parts.push(`${counts['opened']} opened`);
    if (counts['clicked']) parts.push(`${counts['clicked']} clicked`);
    if (counts['deferred']) parts.push(`${counts['deferred']} deferred`);
    if (counts['soft_bounce']) parts.push(`${counts['soft_bounce']} soft bounce`);
    if (counts['hard_bounce']) parts.push(`${counts['hard_bounce']} hard bounce`);
    if (counts['blocked']) parts.push(`${counts['blocked']} blocked`);
    if (counts['failed']) parts.push(`${counts['failed']} failed`);

    if (parts.length === 0) {
      return `Accepted by Brevo, waiting for delivery confirmation (${this.bulkEmailResults.length} queued)`;
    }

    const failedItemWithReason = this.bulkEmailResults.find(r => r.reason && (r.status === 'hard_bounce' || r.status === 'blocked' || r.status === 'failed'));
    if (failedItemWithReason) {
      parts.push(`(${failedItemWithReason.email}: ${failedItemWithReason.reason})`);
    }

    return parts.join(', ');
  }

  get selectedWithEmailCount(): number {
    if (!this.contacts || this.selectedContactIds.size === 0) return 0;
    return this.contacts.filter(c => this.selectedContactIds.has(c.id) && c.email && c.email.trim().length > 0).length;
  }

  get selectedMissingEmailCount(): number {
    if (!this.contacts || this.selectedContactIds.size === 0) return 0;
    return this.contacts.filter(c => this.selectedContactIds.has(c.id) && (!c.email || c.email.trim().length === 0)).length;
  }

  getLeadInitials(name: string): string {
    if (!name) return 'L';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  getAvatarTintClass(idOrIndex: number): string {
    const tints = ['avatar-tint-orange', 'avatar-tint-green', 'avatar-tint-pink', 'avatar-tint-blue', 'avatar-tint-purple'];
    const idx = Math.abs(Number(idOrIndex) || 0) % tints.length;
    return tints[idx];
  }

  getContactFollowupStatus(c: any): string {
    if (!c) return '';
    if (c.followup_status) return c.followup_status;
    const fDate = c.follow_up_date || c.latest_follow_up_date;
    if (!fDate) return '';
    try {
      const d = new Date(fDate);
      const now = new Date();
      d.setHours(0,0,0,0);
      now.setHours(0,0,0,0);
      if (d.getTime() < now.getTime()) return 'Overdue';
      if (d.getTime() === now.getTime()) return 'Due Today';
      return 'Upcoming';
    } catch(e) {
      return '';
    }
  }

  getFollowupBadgeClass(status: string): string {
    switch (status) {
      case 'Overdue': return 'badge rounded-pill bg-danger-subtle text-danger border border-danger-subtle px-3 py-1';
      case 'Due Today': return 'badge rounded-pill bg-warning-subtle text-warning border border-warning-subtle px-3 py-1';
      case 'Upcoming': return 'badge rounded-pill bg-info-subtle text-info border border-info-subtle px-3 py-1';
      default: return 'badge rounded-pill bg-light text-dark px-3 py-1';
    }
  }

  // ─── Bulk Transfer Actions ───
  openBulkTransferModal() {
    if (!this.canTransferLeads) {
      return;
    }
    if (this.selectedContactIds.size > 0) {
      this.bulkTransferScope = 'selected';
    } else {
      this.bulkTransferScope = 'filter';
    }
    this.bulkTransferTargetType = 'single';
    this.bulkTransferTargetAgent = '';
    this.bulkTransferBranch = '';
    this.bulkTransferDepartment = '';
    this.bulkTransferStatus = '';
    this.bulkTransferRemarks = '';
    this.bulkTransferFromAgent = 'all';
    this.bulkTransferFromStatus = 'all';
    this.bulkTransferFromBranch = 'all';
    this.bulkTransferAllocations = [];
    this.showBulkTransferModal = true;
  }

  closeBulkTransferModal() {
    this.showBulkTransferModal = false;
    this.bulkTransferLoading = false;
  }

  onBulkTransferBranchChange() {
    this.bulkTransferDepartment = '';
    this.validateBulkTransferTargetAgent();
  }

  onBulkTransferDepartmentChange() {
    this.validateBulkTransferTargetAgent();
  }

  validateBulkTransferTargetAgent() {
    if (this.bulkTransferTargetAgent) {
      const allowed = this.getBulkTransferFilteredEmployees();
      const stillValid = allowed.some(a => String(a.id) === String(this.bulkTransferTargetAgent));
      if (!stillValid) {
        this.bulkTransferTargetAgent = '';
      }
    }
  }

  getBulkTransferFilteredDepartments(): any[] {
    if (!this.bulkTransferBranch) return [];
    
    // Look up selected branch by ID or Name
    const branch = this.branches.find(b => 
      String(b.id) === String(this.bulkTransferBranch) || 
      b.name === this.bulkTransferBranch
    );
    
    const branchId = branch ? String(branch.id) : String(this.bulkTransferBranch);
    const branchName = branch ? branch.name : this.bulkTransferBranch;

    // Filter departments where branch_id or branch_name matches
    const matched = this.departments.filter(d => 
      (d.branch_id !== null && d.branch_id !== undefined && String(d.branch_id) === branchId) || 
      (d.branch_name && d.branch_name === branchName)
    );

    // If departments are assigned to branches, return matching ones
    if (matched.length > 0) {
      return matched;
    }

    // Fallback: If no departments have branch_id set, or they are global, return all departments
    return this.departments;
  }

  getBulkTransferFilteredEmployees(): any[] {
    let list = this.agents || [];
    if (!list || list.length === 0) return [];

    let branchId: string | null = null;
    let branchName: string | null = null;
    if (this.bulkTransferBranch) {
      const branch = this.branches.find(b => 
        String(b.id) === String(this.bulkTransferBranch) || 
        b.name === this.bulkTransferBranch
      );
      branchId = branch ? String(branch.id) : String(this.bulkTransferBranch);
      branchName = branch ? branch.name : this.bulkTransferBranch;
    }

    let deptId: string | null = null;
    let deptName: string | null = null;
    if (this.bulkTransferDepartment) {
      const dept = this.departments.find(d => 
        String(d.id) === String(this.bulkTransferDepartment) || 
        d.name === this.bulkTransferDepartment
      );
      deptId = dept ? String(dept.id) : String(this.bulkTransferDepartment);
      deptName = dept ? dept.name : this.bulkTransferDepartment;
    }

    // 1. Both Branch and Department selected
    if (branchId && deptId) {
      const matched = list.filter(e => {
        const matchB = (e.branch_id && String(e.branch_id) === branchId) || (e.branch_name && e.branch_name === branchName);
        const matchD = (e.department_id && String(e.department_id) === deptId) || (e.department_name && e.department_name === deptName);
        return matchB && matchD;
      });
      if (matched.length > 0) return matched;

      // If no employee has both, try matching department
      const deptOnly = list.filter(e => (e.department_id && String(e.department_id) === deptId) || (e.department_name && e.department_name === deptName));
      if (deptOnly.length > 0) return deptOnly;

      // Try matching branch
      const branchOnly = list.filter(e => (e.branch_id && String(e.branch_id) === branchId) || (e.branch_name && e.branch_name === branchName));
      if (branchOnly.length > 0) return branchOnly;
    }
    // 2. Only Branch selected
    else if (branchId) {
      const branchOnly = list.filter(e => (e.branch_id && String(e.branch_id) === branchId) || (e.branch_name && e.branch_name === branchName));
      if (branchOnly.length > 0) return branchOnly;
    }
    // 3. Only Department selected
    else if (deptId) {
      const deptOnly = list.filter(e => (e.department_id && String(e.department_id) === deptId) || (e.department_name && e.department_name === deptName));
      if (deptOnly.length > 0) return deptOnly;
    }

    return list;
  }

  addBulkTransferAllocation() {
    this.bulkTransferAllocations.push({ userId: '', userName: '', count: 0 });
  }

  removeBulkTransferAllocation(index: number) {
    this.bulkTransferAllocations.splice(index, 1);
  }

  onBulkTransferAllocationUserChange(index: number) {
    const alloc = this.bulkTransferAllocations[index];
    if (alloc && alloc.userId) {
      const found = this.agents.find(a => String(a.id) === String(alloc.userId));
      alloc.userName = found ? found.name : '';
    }
  }

  autoDistributeBulkTransferCounts() {
    if (this.bulkTransferAllocations.length === 0) return;
    const total = this.bulkTransferEffectiveCount;
    if (total <= 0) return;

    const base = Math.floor(total / this.bulkTransferAllocations.length);
    let remainder = total % this.bulkTransferAllocations.length;

    this.bulkTransferAllocations.forEach((alloc) => {
      alloc.count = base + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder--;
    });
  }

  get bulkTransferEffectiveCount(): number {
    if (this.bulkTransferScope === 'selected') {
      return this.selectedContactIds.size;
    }
    return this.totalContacts;
  }

  get totalBulkTransferAllocated(): number {
    return this.bulkTransferAllocations.reduce((sum, a) => sum + (Number(a.count) || 0), 0);
  }

  get bulkTransferTargetAgentObj(): any {
    if (!this.bulkTransferTargetAgent) return null;
    return this.agents.find(a => String(a.id) === String(this.bulkTransferTargetAgent)) || null;
  }

  get bulkTransferBranchName(): string {
    if (!this.bulkTransferBranch) return 'Keep Existing';
    const b = this.branches.find(br => String(br.id) === String(this.bulkTransferBranch) || br.name === this.bulkTransferBranch);
    return b ? b.name : this.bulkTransferBranch;
  }

  get bulkTransferDepartmentName(): string {
    if (!this.bulkTransferDepartment) return 'Keep Existing';
    const d = this.departments.find(dp => String(dp.id) === String(this.bulkTransferDepartment) || dp.name === this.bulkTransferDepartment);
    return d ? d.name : this.bulkTransferDepartment;
  }

  get bulkTransferStatusName(): string {
    if (!this.bulkTransferStatus) return 'Keep Existing';
    const s = this.leadStatuses.find(st => String(st.id) === String(this.bulkTransferStatus) || st.name === this.bulkTransferStatus);
    return s ? s.name : this.bulkTransferStatus;
  }

  executeBulkTransfer() {
    if (this.bulkTransferLoading) return;

    if (this.bulkTransferScope === 'selected' && this.selectedContactIds.size === 0) {
      Swal.fire('No Leads Selected', 'Please select at least one lead from the table to transfer.', 'warning');
      return;
    }

    if (this.bulkTransferTargetType === 'single') {
      if (!this.bulkTransferTargetAgent) {
        Swal.fire('Employee Required', 'Please choose the employee to receive the leads.', 'warning');
        return;
      }
    } else {
      const valid = this.bulkTransferAllocations.filter(a => a.userId && Number(a.count) > 0);
      if (valid.length === 0) {
        Swal.fire('Allocation Required', 'Please add at least one employee with a lead count greater than 0.', 'warning');
        return;
      }
    }

    const payload: any = {
      remarks: this.bulkTransferRemarks ? this.bulkTransferRemarks.trim() : undefined
    };

    if (this.bulkTransferScope === 'selected') {
      payload.contact_ids = Array.from(this.selectedContactIds);
    } else {
      payload.from_agent_id = this.bulkTransferFromAgent;
      if (this.bulkTransferFromStatus !== 'all') payload.from_status_id = this.bulkTransferFromStatus;
      if (this.bulkTransferFromBranch !== 'all') payload.from_branch_id = this.bulkTransferFromBranch;
    }

    if (this.bulkTransferTargetType === 'single') {
      payload.target_agent_id = this.bulkTransferTargetAgent;
    } else {
      payload.allocations = this.bulkTransferAllocations.filter(a => a.userId && Number(a.count) > 0);
    }

    if (this.bulkTransferBranch) {
      const bObj = this.branches.find(b => String(b.id) === String(this.bulkTransferBranch) || b.name === this.bulkTransferBranch);
      payload.branch_id = bObj ? bObj.id : undefined;
      payload.branch_name = bObj ? bObj.name : this.bulkTransferBranch;
    }
    if (this.bulkTransferDepartment) {
      const dObj = this.departments.find(d => String(d.id) === String(this.bulkTransferDepartment) || d.name === this.bulkTransferDepartment);
      payload.department_id = dObj ? dObj.id : undefined;
      payload.department_name = dObj ? dObj.name : this.bulkTransferDepartment;
    }
    if (this.bulkTransferStatus) {
      const sObj = this.leadStatuses.find(s => String(s.id) === String(this.bulkTransferStatus) || s.name === this.bulkTransferStatus);
      payload.new_status_id = sObj ? sObj.id : undefined;
      payload.new_status_name = sObj ? sObj.name : this.bulkTransferStatus;
    }

    const targetName = this.bulkTransferTargetType === 'single'
      ? (this.agents.find(a => String(a.id) === String(this.bulkTransferTargetAgent))?.name || 'Selected Employee')
      : `${this.bulkTransferAllocations.length} employees`;

    Swal.fire({
      title: 'Confirm Bulk Transfer',
      text: `Are you sure you want to transfer leads to ${targetName}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#4f46e5',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Yes, Transfer Leads'
    }).then((result) => {
      if (result.isConfirmed) {
        this.bulkTransferLoading = true;
        this.api.post('/contacts/bulk-transfer', payload).subscribe({
          next: (res: any) => {
            this.bulkTransferLoading = false;
            if (res.success) {
              this.closeBulkTransferModal();
              this.clearSelection();
              Swal.fire({
                icon: 'success',
                title: 'Transferred Successfully',
                text: res.message || 'Leads have been reallocated.',
                timer: 2500,
                showConfirmButton: false
              });
              this.loadContacts();
            } else {
              Swal.fire('Transfer Error', res.message || 'Failed to transfer leads.', 'error');
            }
          },
          error: (err: any) => {
            this.bulkTransferLoading = false;
            console.error('[executeBulkTransfer] Error:', err);
            const msg = err.error?.message || err.message || 'Failed to transfer leads.';
            Swal.fire('Transfer Failed', msg, 'error');
          }
        });
      }
    });
  }
}