import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import {
  getStoredEnquiries,
  getStoredFeedback,
  updateEnquiryLeadDetails,
  fetchLeadActivity,
  deleteProjectEnquiry,
  deleteSingleEnquiryFile,
  updateFeedbackApproval,
  saveCustomerFeedback,
  deleteCustomerFeedback,
  downloadEnquiryFile,
  getContactMessages,
  deleteContactMessage,
  mapRowToEnquiry,
  PIPELINE_STAGES,
  normalizePipelineStage,
  type ProjectEnquiry,
  type CustomerFeedback,
  type EnquiryStatus,
  type UploadedFileRecord,
  type ContactMessageRecord,
  type LeadActivityRecord,
} from '../lib/storage';
import {
  getVisitorAnalyticsSummary,
  getEmptyAnalyticsSummary,
  clearAnalyticsByRetentionDays,
  fetchAnalyticsDataWithFallback,
  fetchAnalyticsErrorLogs,
  trackEvent,
  getCurrentAttribution,
  type VisitorAnalyticsSummary,
  type AnalyticsSessionRecord,
  type AnalyticsEventRecord,
  type AnalyticsErrorLogRecord,
} from '../lib/analytics';
import {
  computeBusinessIntelligenceSnapshot,
  type DateRangePreset,
  type CustomDateRange,
} from '../lib/analyticsSelectors';
import {
  fetchAnalyticsCampaigns,
  createAnalyticsCampaign,
  deleteAnalyticsCampaign,
  fetchGrowthRecommendations,
  evaluateAndSyncGrowthRecommendations,
  updateGrowthRecommendationStatus,
  fetchAnalyticsGoals,
  saveAnalyticsGoal,
  type CampaignRecord,
  type GrowthRecommendationRecord,
  type RecommendationStatus,
  type AnalyticsGoalRecord,
  type BulkEmailRecipient,
} from '../lib/biStorage';
import {
  DateRangeToolbar,
  AnalyticsLoadingSkeleton,
} from '../components/admin/AdminCharts';
import {
  AdminOverviewSection,
  AdminLiveVisitorsSection,
  AdminTrafficSection,
  AdminClickEventsSection,
  AdminServiceAnalyticsSection,
  AdminBehaviourSection,
} from '../components/admin/AdminBiOverviewSections';
import {
  AdminCampaignManagerSection,
  AdminGrowthInsightsSection,
  AdminRevenueSection,
  AdminExportReportsSection,
  AdminAnalyticsSettingsSection,
} from '../components/admin/AdminGrowthAndReportsSections';
import { AdminBulkEmailSection } from '../components/admin/AdminBulkEmailSection';
import {
  fetchDynamicConfig,
  getDefaultConfigBundle,
  addDynamicService,
  updateDynamicService,
  deleteDynamicService,
  addDynamicFormattingStyle,
  deleteDynamicFormattingStyle,
  addDynamicOutputFormat,
  deleteDynamicOutputFormat,
  addDynamicCustomerType,
  deleteDynamicCustomerType,
  addDynamicReferralSource,
  deleteDynamicReferralSource,
  saveNotificationSettings,
  saveAnalyticsSettings,
  resetDynamicConfigToDefaults,
  type AnalyticsSettingsConfig,
} from '../lib/dynamicConfig';
import {
  generateAdminReplyMessage,
  normalizeWhatsAppPhone,
  type AdminWhatsAppTemplateType,
} from '../lib/whatsapp';
import { validateAdminPasswordStrength } from '../lib/validation';
import type { ServiceItem, ServiceCategoryId } from '../data/servicesData';
import {
  ShieldCheck,
  Search,
  Filter,
  Download,
  CheckCircle2,
  Clock,
  FileText,
  User,
  Phone,
  Mail,
  Building,
  Lock,
  Eye,
  X,
  ExternalLink,
  Layers,
  ChevronDown,
  RefreshCw,
  LogOut,
  Star,
  BarChart3,
  TrendingUp,
  PieChart,
  Users,
  CheckCheck,
  AlertCircle,
  Calendar,
  Save,
  FileCheck2,
  SlidersHorizontal,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  Activity,
  MousePointerClick,
  Plus,
  Trash2,
  RotateCcw,
  Sparkles,
  Tag,
  Settings,
  MessageCircle,
  Pencil,
  Copy,
  Check,
  Bell,
  KeyRound,
  MapPin,
  Send,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Supabase Auth State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [signedInAdminEmail, setSignedInAdminEmail] = useState<string>('');
  const [mustChangePassword, setMustChangePassword] = useState<boolean>(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState<boolean>(false);
  const [forgotPasswordMode, setForgotPasswordMode] = useState<boolean>(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [passwordUpdateLoading, setPasswordUpdateLoading] = useState(false);
  const [passwordUpdateError, setPasswordUpdateError] = useState('');

  // Loading & Error State
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [v3SchemaPending, setV3SchemaPending] = useState<boolean>(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [savingModalUpdates, setSavingModalUpdates] = useState<boolean>(false);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [clearingAnalytics, setClearingAnalytics] = useState<boolean>(false);

  type AdminDashboardTab =
    | 'overview'
    | 'live'
    | 'traffic'
    | 'clicks'
    | 'services'
    | 'behaviour'
    | 'enquiries'
    | 'campaigns'
    | 'bulk-email'
    | 'insights'
    | 'revenue'
    | 'export'
    | 'settings'
    | 'feedback'
    | 'messages'
    | 'config';

  const [activeTab, setActiveTab] = useState<AdminDashboardTab>('overview');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('last_30_days');
  const [customRange, setCustomRange] = useState<CustomDateRange>({
    from: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
    to: new Date().toISOString().slice(0, 10),
  });
  const [includeTestTraffic, setIncludeTestTraffic] = useState<boolean>(false);
  const [analyticsSourceFilter, setAnalyticsSourceFilter] = useState<string>('All');
  const [analyticsDeviceFilter, setAnalyticsDeviceFilter] = useState<string>('All');
  const [analyticsServiceFilter, setAnalyticsServiceFilter] = useState<string>('All');
  const [visitorModalScope, setVisitorModalScope] = useState<'today' | 'total' | null>(null);
  const [todayVisitorFilter, setTodayVisitorFilter] = useState<'all' | 'identified' | 'anonymous'>('all');
  const [todayVisitorSearch, setTodayVisitorSearch] = useState<string>('');
  const [preselectedMailRecipients, setPreselectedMailRecipients] = useState<BulkEmailRecipient[]>([]);

  const handleResetAnalyticsFilters = () => {
    setDatePreset('last_30_days');
    setAnalyticsSourceFilter('All');
    setAnalyticsDeviceFilter('All');
    setAnalyticsServiceFilter('All');
    setIncludeTestTraffic(false);
  };

  // BI Store State (actual live Supabase data only)
  const [biSessions, setBiSessions] = useState<AnalyticsSessionRecord[]>([]);
  const [biEvents, setBiEvents] = useState<AnalyticsEventRecord[]>([]);
  const [biCampaigns, setBiCampaigns] = useState<CampaignRecord[]>([]);
  const [biGoals, setBiGoals] = useState<AnalyticsGoalRecord[]>([]);
  const [biInsights, setBiInsights] = useState<GrowthRecommendationRecord[]>([]);
  const [biInsufficientData, setBiInsufficientData] = useState<boolean>(false);
  const [biErrorLogs, setBiErrorLogs] = useState<AnalyticsErrorLogRecord[]>([]);
  const [analyticsSettings, setAnalyticsSettings] = useState<AnalyticsSettingsConfig>(
    () => getDefaultConfigBundle().analyticsSettings
  );

  // Contact Messages State
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);

  // Enquiries & CRM Lead Modal State
  const [enquiries, setEnquiries] = useState<ProjectEnquiry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [customerTypeFilter, setCustomerTypeFilter] = useState<string>('All');
  const [dateFromFilter, setDateFromFilter] = useState<string>('');
  const [dateToFilter, setDateToFilter] = useState<string>('');
  const [selectedEnquiry, setSelectedEnquiry] = useState<ProjectEnquiry | null>(null);

  const [modalStatus, setModalStatus] = useState<EnquiryStatus>('New enquiry');
  const [modalAdminNotes, setModalAdminNotes] = useState<string>('');
  const [modalConfirmedAmount, setModalConfirmedAmount] = useState<string>('');
  const [modalFollowUpDate, setModalFollowUpDate] = useState<string>('');
  const [modalLeadHistory, setModalLeadHistory] = useState<LeadActivityRecord[]>([]);
  const [modalSaveSuccess, setModalSaveSuccess] = useState<boolean>(false);

  // Feedback State & Management
  const [feedbackList, setFeedbackList] = useState<CustomerFeedback[]>([]);
  const [showAddFeedbackForm, setShowAddFeedbackForm] = useState(false);
  const [fbSearchQuery, setFbSearchQuery] = useState('');
  const [fbStatusFilter, setFbStatusFilter] = useState<string>('All');

  // Add Feedback Form Inputs
  const [fbCustomerName, setFbCustomerName] = useState('');
  const [fbEmail, setFbEmail] = useState('');
  const [fbServiceUsed, setFbServiceUsed] = useState('');
  const [fbOverallRating, setFbOverallRating] = useState<number>(5);
  const [fbQualityRating, setFbQualityRating] = useState<number>(5);
  const [fbDeliveryRating, setFbDeliveryRating] = useState<number>(5);
  const [fbWhatLiked, setFbWhatLiked] = useState('');
  const [fbSuggestions, setFbSuggestions] = useState('');
  const [fbApprovalStatus, setFbApprovalStatus] = useState<'Approved' | 'Pending' | 'Rejected'>('Approved');
  const [fbSuccessToast, setFbSuccessToast] = useState<string | null>(null);

  // Visitor Tracking State
  const [visitorStats, setVisitorStats] = useState<VisitorAnalyticsSummary>(() =>
    getEmptyAnalyticsSummary()
  );

  // Dynamic Content & Dropdowns State
  const defaultCfg = getDefaultConfigBundle();
  const [dynamicServices, setDynamicServices] = useState<ServiceItem[]>(defaultCfg.services);
  const [formattingStyles, setFormattingStyles] = useState<string[]>(defaultCfg.formattingStyles);
  const [outputFormats, setOutputFormats] = useState<string[]>(defaultCfg.outputFormats);
  const [customerTypes, setCustomerTypes] = useState<string[]>(defaultCfg.customerTypes);
  const [referralSources, setReferralSources] = useState<string[]>(defaultCfg.referralSources);

  // Dropdown Quick Add Form Inputs
  const [newStyleInput, setNewStyleInput] = useState('');
  const [newFormatInput, setNewFormatInput] = useState('');
  const [newCustomerTypeInput, setNewCustomerTypeInput] = useState('');
  const [newReferralInput, setNewReferralInput] = useState('');

  // Operations Notification Targets State
  const [notifyEmailInput, setNotifyEmailInput] = useState<string>(defaultCfg.notificationSettings.email);
  const [notifyWhatsAppInput, setNotifyWhatsAppInput] = useState<string>(defaultCfg.notificationSettings.whatsappNumber);
  const [savingNotifySettings, setSavingNotifySettings] = useState<boolean>(false);

  // New / Edit Service Form State
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceCategory, setNewServiceCategory] = useState<ServiceCategoryId>('academic');
  const [newServiceDesc, setNewServiceDesc] = useState('');
  const [newServiceFeatures, setNewServiceFeatures] = useState('');
  const [newServiceTurnaround, setNewServiceTurnaround] = useState('24–48 hours');
  const [newServicePopular, setNewServicePopular] = useState(false);
  const [serviceSearchTerm, setServiceSearchTerm] = useState('');
  const [serviceCategoryTab, setServiceCategoryTab] = useState<string>('all');

  // Config Action Toast Alert
  const [configToast, setConfigToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setConfigToast({ message, type });
    setTimeout(() => setConfigToast(null), 5000);
  };

  // Refresh lists from Supabase independently so partial errors don't block other sections
  const reloadData = useCallback(async () => {
    setIsLoadingData(true);
    setDataError(null);
    const results = await Promise.allSettled([
      getStoredEnquiries(),
      getStoredFeedback(),
      getContactMessages(),
      getVisitorAnalyticsSummary(),
      fetchDynamicConfig(),
      fetchAnalyticsDataWithFallback(),
      fetchAnalyticsCampaigns(),
      fetchAnalyticsGoals(),
      fetchGrowthRecommendations(),
      fetchAnalyticsErrorLogs(),
    ]);

    if (results[0].status === 'fulfilled') {
      setEnquiries(results[0].value);
    } else {
      setDataError(
        results[0].reason?.message ||
          'Database tables are not created yet. Run supabase_setup.sql in Supabase SQL Editor.'
      );
    }
    if (results[1].status === 'fulfilled') setFeedbackList(results[1].value);
    if (results[2].status === 'fulfilled') setContactMessages(results[2].value);
    if (results[3].status === 'fulfilled') setVisitorStats(results[3].value);
    if (results[4].status === 'fulfilled') {
      const cfg = results[4].value;
      setDynamicServices(cfg.services);
      setFormattingStyles(cfg.formattingStyles);
      setOutputFormats(cfg.outputFormats);
      setCustomerTypes(cfg.customerTypes);
      setReferralSources(cfg.referralSources);
      setNotifyEmailInput(cfg.notificationSettings.email);
      setNotifyWhatsAppInput(cfg.notificationSettings.whatsappNumber);
      setAnalyticsSettings(cfg.analyticsSettings);
    }
    if (results[5].status === 'fulfilled') {
      setBiSessions(results[5].value.sessions);
      setBiEvents(results[5].value.events);
      setV3SchemaPending(!results[5].value.v3SchemaReady);
    }
    if (results[6].status === 'fulfilled') setBiCampaigns(results[6].value);
    if (results[7].status === 'fulfilled') setBiGoals(results[7].value);
    if (results[8].status === 'fulfilled') setBiInsights(results[8].value);
    if (results[9].status === 'fulfilled') setBiErrorLogs(results[9].value);
    setIsLoadingData(false);
  }, []);

  // Auto-open enquiry details modal if navigated via ?enquiry=EWD-...
  useEffect(() => {
    const requestedId = searchParams.get('enquiry')?.trim();
    if (!isAuthenticated || !requestedId || enquiries.length === 0) return;

    const match = enquiries.find(
      (enq) => enq.id.toLowerCase() === requestedId.toLowerCase()
    );
    if (match) {
      setActiveTab('enquiries');
      setSelectedEnquiry(match);
      const next = new URLSearchParams(searchParams);
      next.delete('enquiry');
      setSearchParams(next, { replace: true });
    }
  }, [isAuthenticated, enquiries, searchParams, setSearchParams]);

  // Check active Supabase Auth session on mount
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthChecking(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      const authed = Boolean(session?.user);
      setIsAuthenticated(authed);
      setSignedInAdminEmail(session?.user?.email || '');
      setMustChangePassword(Boolean(session?.user?.user_metadata?.must_change_password));
      setAuthChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const authed = Boolean(session?.user);
      setIsAuthenticated(authed);
      setSignedInAdminEmail(session?.user?.email || '');
      if (event === 'PASSWORD_RECOVERY') {
        setMustChangePassword(true);
      } else {
        setMustChangePassword(Boolean(session?.user?.user_metadata?.must_change_password));
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Load records & subscribe to live Realtime new submissions once authenticated
  useEffect(() => {
    if (!isAuthenticated || !isSupabaseConfigured) return;

    reloadData();

    const channel = supabase
      .channel('admin-project-enquiries')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'project_enquiries' },
        (payload) => {
          const incoming = mapRowToEnquiry(payload.new);
          setEnquiries((prev) =>
            prev.some((e) => e.id === incoming.id) ? prev : [incoming, ...prev]
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'project_enquiries' },
        (payload) => {
          const updated = mapRowToEnquiry(payload.new);
          setEnquiries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'project_enquiries' },
        (payload) => {
          const removedId = (payload.old as any)?.id;
          if (removedId) {
            setEnquiries((prev) => prev.filter((e) => e.id !== removedId));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'contact_messages' },
        () => {
          getContactMessages().then(setContactMessages);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'customer_feedback' },
        () => {
          getStoredFeedback().then(setFeedbackList);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, reloadData]);

  // Auto-refresh live visitor & session telemetry every 20s while viewing Live Visitors or Overview
  useEffect(() => {
    if (!isAuthenticated || !isSupabaseConfigured) return;
    if (activeTab !== 'live' && activeTab !== 'overview') return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      Promise.allSettled([fetchAnalyticsDataWithFallback(), getVisitorAnalyticsSummary()]).then(
        ([bundleRes, legacyRes]) => {
          if (bundleRes.status === 'fulfilled') {
            setBiSessions(bundleRes.value.sessions);
            setBiEvents(bundleRes.value.events);
            setV3SchemaPending(!bundleRes.value.v3SchemaReady);
          }
          if (legacyRes.status === 'fulfilled') {
            setVisitorStats(legacyRes.value);
          }
        }
      );
    }, 20000);

    return () => window.clearInterval(timer);
  }, [isAuthenticated, activeTab]);

  // When opening an enquiry modal, sync its CRM status, notes, confirmed order value, follow-up date & activity timeline
  useEffect(() => {
    if (selectedEnquiry) {
      setModalStatus(normalizePipelineStage(selectedEnquiry.status));
      setModalAdminNotes(selectedEnquiry.adminNotes || '');
      setModalConfirmedAmount(
        selectedEnquiry.confirmedAmount !== undefined ? String(selectedEnquiry.confirmedAmount) : ''
      );
      setModalFollowUpDate(selectedEnquiry.followUpDate || '');
      setModalSaveSuccess(false);
      fetchLeadActivity(selectedEnquiry.id).then(setModalLeadHistory);
    } else {
      setModalLeadHistory([]);
    }
  }, [selectedEnquiry]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');

    if (!isSupabaseConfigured) {
      setAuthError('Authentication service is currently unavailable.');
      return;
    }

    setAuthLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: adminEmail.trim(),
      password: adminPassword,
    });
    setAuthLoading(false);

    if (error || !data.session) {
      setAuthError(error?.message || 'Invalid administrator credentials.');
    } else {
      setIsAuthenticated(true);
      setSignedInAdminEmail(data.user?.email || adminEmail.trim());
      setMustChangePassword(Boolean(data.user?.user_metadata?.must_change_password));
      setAdminPassword('');
    }
  };

  const handlePasswordResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');

    const target = adminEmail.trim();
    if (!target || !target.includes('@')) {
      setAuthError('Please enter your registered administrator email address.');
      return;
    }

    setAuthLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(target, {
      redirectTo: `${window.location.origin}/admin`,
    });
    setAuthLoading(false);

    if (error) {
      setAuthError(error.message || 'Unable to send password reset email.');
    } else {
      setAuthSuccessMsg('If an administrator account matches that email, a password reset link has been sent.');
    }
  };

  const handleUpdateAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordUpdateError('');

    const strengthError = validateAdminPasswordStrength(newPasswordInput);
    if (strengthError) {
      setPasswordUpdateError(strengthError);
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordUpdateError('Passwords do not match.');
      return;
    }

    setPasswordUpdateLoading(true);
    const { error } = await supabase.auth.updateUser({
      password: newPasswordInput,
      data: { must_change_password: false },
    });
    setPasswordUpdateLoading(false);

    if (error) {
      setPasswordUpdateError(error.message || 'Could not update password.');
      return;
    }

    setMustChangePassword(false);
    setShowChangePasswordModal(false);
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    showToast('Administrator password updated securely.');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setMustChangePassword(false);
    setShowChangePasswordModal(false);
    setEnquiries([]);
    setFeedbackList([]);
  };

  // Filtered Enquiries (Search by name, mobile, ID, email, location; Filter by status, category, client type & date range)
  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const qDigits = q.replace(/[^0-9]/g, '');
      const fullPhone = `${item.customer.countryCode || ''} ${item.customer.phone}`.toLowerCase();
      const phoneDigits = fullPhone.replace(/[^0-9]/g, '');

      const matchesSearch =
        q === '' ||
        item.id.toLowerCase().includes(q) ||
        item.customer.name.toLowerCase().includes(q) ||
        fullPhone.includes(q) ||
        (qDigits.length >= 3 && phoneDigits.includes(qDigits)) ||
        item.customer.email.toLowerCase().includes(q) ||
        (item.customer.organization || '').toLowerCase().includes(q) ||
        (item.customer.city || '').toLowerCase().includes(q) ||
        (item.customer.state || '').toLowerCase().includes(q) ||
        (item.customer.country || '').toLowerCase().includes(q) ||
        (item.referralSource || '').toLowerCase().includes(q) ||
        item.projectTitle.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'All' ||
        normalizePipelineStage(item.status) === normalizePipelineStage(statusFilter);
      const matchesCategory =
        categoryFilter === 'All' ||
        item.selectedCategory === categoryFilter ||
        (categoryFilter === 'Academic Documentation Formatting' &&
          item.selectedCategory.toLowerCase().includes('academic')) ||
        (categoryFilter === 'Full-Stack Development' &&
          (item.selectedCategory.toLowerCase().includes('full-stack') ||
            item.selectedCategory.toLowerCase().includes('web'))) ||
        (categoryFilter === 'Graphic Design' &&
          item.selectedCategory.toLowerCase().includes('graphic')) ||
        (categoryFilter === 'UI/UX & Digital Product Design' &&
          (item.selectedCategory.toLowerCase().includes('ui') ||
            item.selectedCategory.toLowerCase().includes('ux')));
      const matchesCustomerType =
        customerTypeFilter === 'All' || item.customer.customerType === customerTypeFilter;

      const createdDate = (item.submissionDate || '').slice(0, 10);
      const matchesDateFrom = !dateFromFilter || (createdDate && createdDate >= dateFromFilter);
      const matchesDateTo = !dateToFilter || (createdDate && createdDate <= dateToFilter);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesCategory &&
        matchesCustomerType &&
        matchesDateFrom &&
        matchesDateTo
      );
    });
  }, [
    enquiries,
    searchQuery,
    statusFilter,
    categoryFilter,
    customerTypeFilter,
    dateFromFilter,
    dateToFilter,
  ]);

  // Unified Real-Data BI Snapshot bound dynamically to Analytics Filters
  const biSnapshot = useMemo(
    () =>
      computeBusinessIntelligenceSnapshot(
        biSessions,
        biEvents,
        enquiries,
        datePreset,
        customRange,
        includeTestTraffic,
        {
          source: analyticsSourceFilter,
          device: analyticsDeviceFilter,
          service: analyticsServiceFilter,
        }
      ),
    [
      biSessions,
      biEvents,
      enquiries,
      datePreset,
      customRange,
      includeTestTraffic,
      analyticsSourceFilter,
      analyticsDeviceFilter,
      analyticsServiceFilter,
    ]
  );

  // Enquiry CRM Summary Counters (Module 7)
  const enquiryKPIs = useMemo(() => {
    const total = enquiries.length;
    const newCount = enquiries.filter(
      (e) => normalizePipelineStage(e.status) === 'New enquiry'
    ).length;
    const pendingCount = enquiries.filter((e) => {
      const s = normalizePipelineStage(e.status);
      return (
        s === 'New enquiry' ||
        s === 'Contacted' ||
        s === 'Follow-up required' ||
        s === 'Quotation sent' ||
        s === 'Negotiation'
      );
    }).length;
    const todayIso = new Date().toISOString().slice(0, 10);
    const followUpsDue = enquiries.filter((e) => {
      const s = normalizePipelineStage(e.status);
      return (
        s === 'Follow-up required' ||
        (e.followUpDate &&
          e.followUpDate <= todayIso &&
          s !== 'Confirmed' &&
          s !== 'Work in progress' &&
          s !== 'Completed' &&
          s !== 'Lost / Not interested')
      );
    }).length;
    const confirmedCount = enquiries.filter((e) => {
      const s = normalizePipelineStage(e.status);
      return s === 'Confirmed' || s === 'Work in progress' || s === 'Completed';
    }).length;
    const lostCount = enquiries.filter(
      (e) => normalizePipelineStage(e.status) === 'Lost / Not interested'
    ).length;
    const confirmedRevenue = enquiries
      .filter((e) => {
        const s = normalizePipelineStage(e.status);
        return s === 'Confirmed' || s === 'Work in progress' || s === 'Completed';
      })
      .reduce((sum, e) => sum + (e.confirmedAmount || 0), 0);

    return {
      total,
      newCount,
      pendingCount,
      followUpsDue,
      confirmedCount,
      lostCount,
      confirmedRevenue,
      conversionPct: total > 0 ? Math.round((confirmedCount / total) * 100) : 0,
    };
  }, [enquiries]);

  // Update Status in Table directly
  const handleStatusChange = async (enquiryId: string, newStatus: EnquiryStatus) => {
    const oldEnquiry = enquiries.find((e) => e.id === enquiryId);
    setUpdatingStatusId(enquiryId);
    try {
      const res = await updateEnquiryLeadDetails(enquiryId, {
        status: newStatus,
        oldStatus: oldEnquiry?.status,
        actorEmail: signedInAdminEmail,
      });
      if (res.ok) {
        setDataError(null);
        setEnquiries((prev) =>
          prev.map((e) => (e.id === enquiryId ? { ...e, status: newStatus } : e))
        );
        if (selectedEnquiry && selectedEnquiry.id === enquiryId) {
          setSelectedEnquiry({ ...selectedEnquiry, status: newStatus });
          fetchLeadActivity(enquiryId).then(setModalLeadHistory);
        }
        showToast(`Status for ${enquiryId} updated to "${newStatus}".`, 'success');
      } else {
        const msg = res.error || 'Failed to update enquiry status.';
        setDataError(msg);
        showToast(msg, 'error');
      }
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // Save Lead Pipeline Stage, Follow-up Date, Confirmed Order ₹ & Notes inside Modal
  const handleSaveModalUpdates = async () => {
    if (!selectedEnquiry) return;
    const parsedAmount =
      modalConfirmedAmount.trim() !== '' && !Number.isNaN(Number(modalConfirmedAmount))
        ? Number(modalConfirmedAmount)
        : null;

    setSavingModalUpdates(true);
    try {
      const res = await updateEnquiryLeadDetails(selectedEnquiry.id, {
        status: modalStatus,
        adminNotes: modalAdminNotes,
        confirmedAmount: parsedAmount,
        followUpDate: modalFollowUpDate.trim() || null,
        oldStatus: selectedEnquiry.status,
        actorEmail: signedInAdminEmail,
      });
      if (res.ok) {
        setDataError(null);
        const updatedFields = {
          status: modalStatus,
          adminNotes: modalAdminNotes,
          confirmedAmount: parsedAmount ?? undefined,
          followUpDate: modalFollowUpDate.trim() || undefined,
        };
        setEnquiries((prev) =>
          prev.map((e) => (e.id === selectedEnquiry.id ? { ...e, ...updatedFields } : e))
        );
        setSelectedEnquiry({
          ...selectedEnquiry,
          ...updatedFields,
        });
        fetchLeadActivity(selectedEnquiry.id).then(setModalLeadHistory);
        setModalSaveSuccess(true);
        showToast(`Saved lead status & details for ${selectedEnquiry.id}.`, 'success');
        setTimeout(() => setModalSaveSuccess(false), 2500);
      } else {
        showToast(res.error || 'Failed to save changes.', 'error');
      }
    } finally {
      setSavingModalUpdates(false);
    }
  };

  const handleCreateCampaign = async (input: {
    campaignName: string;
    source: string;
    medium: string;
    description?: string;
    targetPath: string;
    trackedUrl: string;
  }) => {
    const res = await createAnalyticsCampaign(input);
    if (res.ok && res.record) {
      setBiCampaigns((prev) => [res.record!, ...prev]);
      showToast(`Created campaign "${input.campaignName}"!`);
    } else {
      showToast(res.error || 'Failed to create campaign (run v3 analytics migration first).', 'error');
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    const ok = await deleteAnalyticsCampaign(id);
    if (ok) {
      setBiCampaigns((prev) => prev.filter((c) => c.id !== id));
      showToast('Deleted campaign.', 'info');
    }
  };

  const handleRefreshInsights = async () => {
    const { insights, insufficientData } = await evaluateAndSyncGrowthRecommendations(biSnapshot);
    setBiInsights(insights);
    setBiInsufficientData(insufficientData);
    showToast(
      insufficientData
        ? 'Insufficient data yet for recommendations.'
        : `Evaluated ${insights.length} business growth insights.`,
      insufficientData ? 'info' : 'success'
    );
  };

  const handleUpdateInsightStatus = async (id: string, status: RecommendationStatus) => {
    const res = await updateGrowthRecommendationStatus(id, status);
    if (res.ok) {
      setBiInsights((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      showToast(`Recommendation marked as ${status}.`);
    }
  };

  const handleSaveAnalyticsSettings = async (next: AnalyticsSettingsConfig) => {
    const res = await saveAnalyticsSettings(next);
    if (res.success) {
      setAnalyticsSettings(next);
      showToast('Saved privacy and analytics preferences.');
    } else {
      showToast(res.error || 'Failed to save settings.', 'error');
    }
  };

  const handleCreateGoal = async (g: {
    title: string;
    metricKey: string;
    targetValue: number;
    periodLabel: string;
  }) => {
    const res = await saveAnalyticsGoal(g);
    if (res.ok && res.record) {
      setBiGoals((prev) => [res.record!, ...prev]);
      showToast(`Added goal "${g.title}".`);
    } else {
      showToast(res.error || 'Failed to save goal.', 'error');
    }
  };

  const handlePurgeAnalyticsData = async (mode: 'retention' | 'test_only' | 'all') => {
    const confirmMsg =
      mode === 'test_only'
        ? 'Delete all tagged test sessions, events, and test enquiries?'
        : `Purge analytics records older than ${analyticsSettings.retentionDays} days?`;
    if (!window.confirm(confirmMsg)) return;
    setClearingAnalytics(true);
    const days = mode === 'all' ? 0 : analyticsSettings.retentionDays;
    const res = await clearAnalyticsByRetentionDays(days, mode === 'test_only');
    setClearingAnalytics(false);
    if (res.success) {
      await reloadData();
      showToast('Analytics cleanup completed.', 'info');
    } else {
      showToast(res.error || 'Cleanup failed.', 'error');
    }
  };

  const handleSendTestEventSuite = async () => {
    const attr = getCurrentAttribution();
    await trackEvent('service_click', {
      pageUrl: '/services',
      serviceCategory: 'Academic Documentation Formatting',
      buttonId: 'admin_qa_probe',
      metadata: { isAdminProbe: true, sessionSample: attr.sessionId.slice(0, 8) },
    });
    await reloadData();
    showToast('Triggered diagnostic event (toggle "Include Test Traffic" to view ?ewd_test=1 sessions).', 'info');
  };

  // Delete an Enquiry + its uploaded files
  const handleDeleteEnquiry = async (enquiry: ProjectEnquiry) => {
    if (
      !window.confirm(
        `Permanently delete enquiry ${enquiry.id} ("${enquiry.projectTitle}") and its attached files?`
      )
    ) {
      return;
    }
    const res = await deleteProjectEnquiry(enquiry.id, enquiry.files);
    if (res.ok) {
      setEnquiries((prev) => prev.filter((e) => e.id !== enquiry.id));
      setSelectedEnquiry(null);
    } else {
      alert(res.error || 'Failed to delete enquiry.');
    }
  };

  // Delete Contact Message
  const handleDeleteContactMessage = async (id: string, senderName: string) => {
    if (!window.confirm(`Delete contact message from "${senderName}"?`)) return;
    const ok = await deleteContactMessage(id);
    if (ok) {
      setContactMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  // Securely download uploaded customer file via authenticated Supabase Blob download
  const handleDownloadFile = async (file: UploadedFileRecord) => {
    if (!file.storagePath) {
      alert(`File "${file.fileName}" has no cloud storage path.`);
      return;
    }
    setDownloadingFileId(file.id);
    const { ok, error } = await downloadEnquiryFile(file.storagePath, file.fileName);
    setDownloadingFileId(null);

    if (ok) {
      void trackEvent('file_download', {
        buttonId: `admin_file_${file.fileCategory}`,
        metadata: { fileCategory: file.fileCategory },
      });
    } else {
      alert(`Could not download "${file.fileName}": ${error || 'Access denied'}`);
    }
  };

  // Delete a single uploaded customer file inside an enquiry
  const handleDeleteSingleFile = async (enquiry: ProjectEnquiry, file: UploadedFileRecord) => {
    if (!window.confirm(`Permanently delete file "${file.fileName}" from ${enquiry.id}?`)) return;
    setDeletingFileId(file.id);
    const { ok, updatedFiles, error } = await deleteSingleEnquiryFile(enquiry, file);
    setDeletingFileId(null);

    if (!ok) {
      showToast(error || `Could not delete "${file.fileName}".`, 'error');
      return;
    }

    setEnquiries((prev) =>
      prev.map((item) => (item.id === enquiry.id ? { ...item, files: updatedFiles } : item))
    );
    setSelectedEnquiry((prev) =>
      prev?.id === enquiry.id ? { ...prev, files: updatedFiles } : prev
    );
    showToast(`Deleted "${file.fileName}" from ${enquiry.id}.`, 'info');
  };

  // Save Operations Notification Email & WhatsApp Target
  const handleSaveNotificationSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = notifyEmailInput.trim();
    const cleanedPhone = notifyWhatsAppInput.replace(/[^0-9]/g, '');

    if (!cleanedEmail || !cleanedEmail.includes('@')) {
      showToast('Please enter a valid operations email address.', 'error');
      return;
    }
    if (cleanedPhone.length < 10) {
      showToast('Please enter a valid WhatsApp number with country code (e.g. 918667539573).', 'error');
      return;
    }

    setSavingNotifySettings(true);
    const res = await saveNotificationSettings({
      email: cleanedEmail,
      whatsappNumber: cleanedPhone,
    });
    setSavingNotifySettings(false);

    if (!res.success) {
      showToast(res.error || 'Failed to save notification settings.', 'error');
      return;
    }
    setNotifyEmailInput(res.data.email);
    setNotifyWhatsAppInput(res.data.whatsappNumber);
    showToast('Saved notification email & WhatsApp target settings live.');
  };

  // Feedback Approval Toggle
  const handleFeedbackStatus = async (id: string, status: 'Approved' | 'Rejected' | 'Pending') => {
    const ok = await updateFeedbackApproval(id, status);
    if (ok) {
      setFeedbackList((prev) =>
        prev.map((f) => (f.id === id ? { ...f, approvalStatus: status } : f))
      );
    }
  };

  // Add Feedback Submit Handler
  const handleAddFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbCustomerName.trim()) {
      alert('Please enter the customer name.');
      return;
    }
    if (!fbWhatLiked.trim()) {
      alert('Please enter what the customer liked or their testimonial text.');
      return;
    }

    const res = await saveCustomerFeedback(
      {
        customerName: fbCustomerName.trim(),
        email: fbEmail.trim() || 'client@feedback.local',
        serviceUsed: fbServiceUsed.trim() || 'Academic Documentation Formatting',
        overallRating: Number(fbOverallRating) || 5,
        qualityRating: Number(fbQualityRating) || 5,
        deliveryRating: Number(fbDeliveryRating) || 5,
        whatLiked: fbWhatLiked.trim(),
        suggestions: fbSuggestions.trim() || undefined,
      },
      fbApprovalStatus
    );

    if (!res.success || !res.record) {
      alert(res.error || 'Failed to save testimonial to Supabase.');
      return;
    }

    setFeedbackList((prev) => [res.record!, ...prev]);

    // Reset inputs
    setFbCustomerName('');
    setFbEmail('');
    setFbServiceUsed('');
    setFbOverallRating(5);
    setFbQualityRating(5);
    setFbDeliveryRating(5);
    setFbWhatLiked('');
    setFbSuggestions('');
    setFbApprovalStatus('Approved');
    setShowAddFeedbackForm(false);
    setFbSuccessToast(`Testimonial from "${res.record.customerName}" added successfully!`);
    setTimeout(() => setFbSuccessToast(null), 3500);
  };

  // Delete Feedback Handler
  const handleDeleteFeedback = async (id: string, customerName: string) => {
    if (window.confirm(`Are you sure you want to permanently delete feedback from "${customerName}"?`)) {
      const ok = await deleteCustomerFeedback(id);
      if (ok) {
        setFeedbackList((prev) => prev.filter((f) => f.id !== id));
        setFbSuccessToast(`Feedback from "${customerName}" deleted.`);
        setTimeout(() => setFbSuccessToast(null), 3000);
      }
    }
  };

  // Filtered Feedback Computation
  const filteredFeedback = useMemo(() => {
    return feedbackList.filter((fb) => {
      const q = fbSearchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        fb.customerName.toLowerCase().includes(q) ||
        fb.email.toLowerCase().includes(q) ||
        fb.serviceUsed.toLowerCase().includes(q) ||
        fb.whatLiked.toLowerCase().includes(q);
      const matchesStatus =
        fbStatusFilter === 'All' || fb.approvalStatus === fbStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [feedbackList, fbSearchQuery, fbStatusFilter]);

  // Feedback Summary Statistics
  const feedbackStats = useMemo(() => {
    const total = feedbackList.length;
    const approved = feedbackList.filter((f) => f.approvalStatus === 'Approved').length;
    const pending = feedbackList.filter((f) => f.approvalStatus === 'Pending').length;
    const avgRating =
      total > 0
        ? (feedbackList.reduce((acc, f) => acc + f.overallRating, 0) / total).toFixed(1)
        : '5.0';
    return { total, approved, pending, avgRating };
  }, [feedbackList]);

  // CSV / Excel-compatible UTF-8 Export Functionality
  const exportEnquiriesToCSV = () => {
    const recordsToExport = filteredEnquiries.length > 0 ? filteredEnquiries : enquiries;
    if (recordsToExport.length === 0) {
      showToast('No enquiries to export.', 'info');
      return;
    }

    const esc = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const headers = [
      'Enquiry ID',
      'Submitted Date & Time',
      'Customer Name',
      'Email',
      'Country Code',
      'Mobile Number',
      'Institution / Company',
      'Department',
      'City',
      'State',
      'Country',
      'Customer Type',
      'Category',
      'Services',
      'Project Title',
      'Formatting / Tech Style',
      'Output Format',
      'Pages / Slides / Designs',
      'Delivery Date',
      'How Did You Find Us',
      'First-Touch Source',
      'Last-Touch Source',
      'UTM Campaign',
      'Lead Stage',
      'Confirmed Amount INR',
      'Follow-Up Date',
      'Files Count',
      'Admin Notes',
    ];

    const rows = recordsToExport.map((e) => [
      esc(e.id),
      esc(new Date(e.submissionDate).toLocaleString()),
      esc(e.customer.name),
      esc(e.customer.email),
      esc(e.customer.countryCode || ''),
      esc(e.customer.phone),
      esc(e.customer.organization || ''),
      esc(e.customer.department || ''),
      esc(e.customer.city || ''),
      esc(e.customer.state || ''),
      esc(e.customer.country || ''),
      esc(e.customer.customerType),
      esc(e.selectedCategory),
      esc(e.selectedServices.join('; ')),
      esc(e.projectTitle),
      esc(e.formattingStyle),
      esc(e.preferredOutputFormat),
      esc(e.numberOfPages || ''),
      esc(e.expectedDelivery),
      esc(e.referralSource || ''),
      esc(e.firstTouchSource || ''),
      esc(e.lastTouchSource || ''),
      esc(e.utmCampaign || ''),
      esc(normalizePipelineStage(e.status)),
      esc(e.confirmedAmount ?? ''),
      esc(e.followUpDate || ''),
      esc(e.files.length),
      esc(e.adminNotes || ''),
    ]);

    const csvString = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EWD_Enquiries_Export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const getStatusBadgeClass = (status: EnquiryStatus) => {
    switch (normalizePipelineStage(status)) {
      case 'New enquiry':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Contacted':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Follow-up required':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Quotation sent':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Negotiation':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'Confirmed':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'Work in progress':
        return 'bg-cyan-50 text-cyan-800 border-cyan-200';
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Lost / Not interested':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  // --- DYNAMIC SERVICES & FORM DROPDOWNS HANDLERS ---
  const resetServiceForm = () => {
    setEditingServiceId(null);
    setNewServiceName('');
    setNewServiceCategory('academic');
    setNewServiceDesc('');
    setNewServiceFeatures('');
    setNewServiceTurnaround('24–48 hours');
    setNewServicePopular(false);
  };

  const handleStartEditService = (service: ServiceItem) => {
    setEditingServiceId(service.id);
    setNewServiceName(service.name);
    setNewServiceCategory(service.categoryId);
    setNewServiceDesc(service.description);
    setNewServiceFeatures((service.features || []).join(', '));
    setNewServiceTurnaround(service.turnaround || '24–48 hours');
    setNewServicePopular(Boolean(service.popular));
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  const handleCreateOrUpdateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim()) {
      showToast('Please provide a service title.', 'info');
      return;
    }
    const catMap: Record<ServiceCategoryId, string> = {
      academic: 'Academic Documentation Formatting',
      webdev: 'Full-Stack Development',
      graphic: 'Graphic Design',
      uiux: 'UI/UX & Digital Product Design',
    };
    const featuresArr = newServiceFeatures
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);

    const payload: ServiceItem = {
      id: editingServiceId || `service-custom-${Date.now()}`,
      name: newServiceName.trim(),
      categoryId: newServiceCategory,
      category: catMap[newServiceCategory],
      description:
        newServiceDesc.trim() ||
        `Professional ${newServiceName.trim()} service customized to exact academic and industry guidelines.`,
      features:
        featuresArr.length > 0
          ? featuresArr
          : ['Custom tailored solution', 'Fast turnaround guarantee', 'Free revisions included'],
      turnaround: newServiceTurnaround.trim() || '24–48 hours',
      popular: newServicePopular,
    };

    const res = editingServiceId
      ? await updateDynamicService(dynamicServices, payload)
      : await addDynamicService(dynamicServices, payload);

    if (res.success) {
      setDynamicServices(res.data);
      const actionVerb = editingServiceId ? 'updated' : 'published';
      resetServiceForm();
      showToast(`Service "${payload.name}" ${actionVerb} on live website and form!`);
    } else {
      showToast(res.error || 'Failed to save service to Supabase.', 'error');
    }
  };

  const handleToggleServicePopular = async (service: ServiceItem) => {
    const updatedService = { ...service, popular: !service.popular };
    const res = await updateDynamicService(dynamicServices, updatedService);
    if (res.success) {
      setDynamicServices(res.data);
      showToast(
        updatedService.popular
          ? `"${service.name}" featured on Home & Services.`
          : `Removed "${service.name}" from Featured list.`
      );
    } else {
      showToast(res.error || 'Failed to update service.', 'error');
    }
  };

  const handleDeleteService = async (serviceId: string, serviceName: string) => {
    if (
      window.confirm(
        `Are you sure you want to delete "${serviceName}"? It will be immediately removed from the Services page and Project Submit form.`
      )
    ) {
      const res = await deleteDynamicService(dynamicServices, serviceId);
      if (res.success) {
        setDynamicServices(res.data);
        if (editingServiceId === serviceId) resetServiceForm();
        showToast(`Deleted "${serviceName}" from catalog.`);
      } else {
        showToast(res.error || 'Failed to delete service.', 'error');
      }
    }
  };

  // Dynamic Formatting Style Handlers
  const handleAddStyle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStyleInput.trim()) return;
    const label = newStyleInput.trim();
    const res = await addDynamicFormattingStyle(formattingStyles, label);
    if (res.success) {
      setFormattingStyles(res.data);
      setNewStyleInput('');
      showToast(`Added formatting style "${label}"!`);
    } else {
      showToast(res.error || `Could not add style "${label}".`, 'error');
    }
  };

  const handleDeleteStyle = async (style: string) => {
    const res = await deleteDynamicFormattingStyle(formattingStyles, style);
    if (res.success) {
      setFormattingStyles(res.data);
      showToast(`Removed formatting style "${style}".`);
    } else {
      showToast(res.error || `Failed to remove "${style}".`, 'error');
    }
  };

  // Dynamic Output Format Handlers
  const handleAddOutputFormat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFormatInput.trim()) return;
    const label = newFormatInput.trim();
    const res = await addDynamicOutputFormat(outputFormats, label);
    if (res.success) {
      setOutputFormats(res.data);
      setNewFormatInput('');
      showToast(`Added output format "${label}"!`);
    } else {
      showToast(res.error || `Could not add output format.`, 'error');
    }
  };

  const handleDeleteOutputFormat = async (format: string) => {
    const res = await deleteDynamicOutputFormat(outputFormats, format);
    if (res.success) {
      setOutputFormats(res.data);
      showToast(`Removed output format "${format}".`);
    } else {
      showToast(res.error || `Failed to remove "${format}".`, 'error');
    }
  };

  // Dynamic Customer Type Handlers
  const handleAddCustomerType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerTypeInput.trim()) return;
    const label = newCustomerTypeInput.trim();
    const res = await addDynamicCustomerType(customerTypes, label);
    if (res.success) {
      setCustomerTypes(res.data);
      setNewCustomerTypeInput('');
      showToast(`Added customer type "${label}"!`);
    } else {
      showToast(res.error || `Could not add customer type.`, 'error');
    }
  };

  const handleDeleteCustomerType = async (type: string) => {
    const res = await deleteDynamicCustomerType(customerTypes, type);
    if (res.success) {
      setCustomerTypes(res.data);
      showToast(`Removed customer type "${type}".`);
    } else {
      showToast(res.error || `Failed to remove "${type}".`, 'error');
    }
  };

  // Dynamic Referral Source Handlers
  const handleAddReferralSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReferralInput.trim()) return;
    const label = newReferralInput.trim();
    const res = await addDynamicReferralSource(referralSources, label);
    if (res.success) {
      setReferralSources(res.data);
      setNewReferralInput('');
      showToast(`Added referral source "${label}"!`);
    } else {
      showToast(res.error || `Could not add referral source.`, 'error');
    }
  };

  const handleDeleteReferralSource = async (source: string) => {
    const res = await deleteDynamicReferralSource(referralSources, source);
    if (res.success) {
      setReferralSources(res.data);
      showToast(`Removed referral source "${source}".`);
    } else {
      showToast(res.error || `Failed to remove "${source}".`, 'error');
    }
  };

  // Reset Everything to Defaults
  const handleResetToDefaults = async () => {
    if (
      window.confirm(
        'Are you sure you want to reset all dynamic services and dropdown items back to factory defaults?'
      )
    ) {
      const res = await resetDynamicConfigToDefaults();
      if (res.ok) {
        await reloadData();
        resetServiceForm();
        showToast('All services and dropdown options reset to factory defaults.');
      } else {
        showToast(res.error || 'Failed to reset dynamic configuration.', 'error');
      }
    }
  };

  // Filtered Dynamic Services in CMS view
  const filteredDynamicServices = useMemo(() => {
    return dynamicServices.filter((s) => {
      const matchesSearch =
        serviceSearchTerm === '' ||
        s.name.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
        s.category.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
        s.description.toLowerCase().includes(serviceSearchTerm.toLowerCase());
      const matchesCat =
        serviceCategoryTab === 'all' || s.categoryId === serviceCategoryTab;
      return matchesSearch && matchesCat;
    });
  }, [dynamicServices, serviceSearchTerm, serviceCategoryTab]);

  // Checking active session
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center px-4 py-16">
        <div className="flex flex-col items-center gap-3 text-[#17283C]">
          <span className="w-8 h-8 border-4 border-[#20B6A3]/30 border-t-[#20B6A3] rounded-full animate-spin"></span>
          <span className="text-xs font-semibold text-[#5C6E82]">Verifying secure admin session...</span>
        </div>
      </div>
    );
  }

  // If NOT logged in, show secure Administrator Authentication Card (with Reset Password option)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-gray-100 max-w-md w-full space-y-6 text-center">
          <div className="flex justify-center mx-auto">
            <img
              src="/logo.png"
              alt="Easy Way Documenting Logo"
              className="h-16 w-auto object-contain drop-shadow"
            />
          </div>

          <div>
            <h1 className="text-2xl font-bold font-['Poppins',sans-serif] text-[#17283C]">
              {forgotPasswordMode ? 'Reset Admin Password' : 'Admin Control Portal'}
            </h1>
            <p className="text-xs text-[#5C6E82] mt-1">
              {forgotPasswordMode
                ? 'Enter your administrator email to receive a secure reset link'
                : 'Sign in with your authorized administrator credentials'}
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-xl text-left">
              Authentication service is currently unavailable. Please try again later.
            </div>
          )}

          {authError && (
            <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl text-left">
              {authError}
            </div>
          )}

          {authSuccessMsg && (
            <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-left">
              {authSuccessMsg}
            </div>
          )}

          {forgotPasswordMode ? (
            <form onSubmit={handlePasswordResetRequest} className="space-y-4">
              <div className="text-left">
                <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="Enter administrator email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/50"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-[#17283C] hover:bg-[#20B6A3] text-white text-sm font-bold py-3.5 rounded-xl shadow-md transition-colors disabled:opacity-60"
              >
                {authLoading ? 'Sending Reset Link...' : 'Send Password Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setForgotPasswordMode(false);
                  setAuthError('');
                  setAuthSuccessMsg('');
                }}
                className="text-xs font-semibold text-[#20B6A3] hover:underline"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="text-left">
                <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="Enter administrator email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/50"
                />
              </div>

              <div className="text-left">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#17283C]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotPasswordMode(true);
                      setAuthError('');
                      setAuthSuccessMsg('');
                    }}
                    className="text-[11px] font-semibold text-[#20B6A3] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  placeholder="Enter administrator password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/50"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-[#17283C] hover:bg-[#20B6A3] text-white text-sm font-bold py-3.5 rounded-xl shadow-md transition-colors disabled:opacity-60"
              >
                {authLoading ? 'Signing In...' : 'Sign In to Admin Portal'}
              </button>
            </form>
          )}

          <p className="text-[11px] text-gray-400">
            Authorized personnel only. Protected by Role-Based Authentication &amp; Row Level Security.
          </p>
        </div>
      </div>
    );
  }

  // Force mandatory password update on first login with a temporary password or recovery link
  if (mustChangePassword) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center px-4 py-16">
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-gray-100 max-w-md w-full space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#17283C] text-[#20B6A3] flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold font-['Poppins',sans-serif] text-[#17283C]">
              Change Temporary Password Required
            </h1>
            <p className="text-xs text-[#5C6E82]">
              For security, please set a strong permanent administrator password before accessing customer enquiries.
            </p>
          </div>

          {passwordUpdateError && (
            <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl">
              {passwordUpdateError}
            </div>
          )}

          <form onSubmit={handleUpdateAdminPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                New Strong Password
              </label>
              <input
                type="password"
                required
                placeholder="Min 8 chars, upper, lower, number & symbol"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                placeholder="Re-enter new password"
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/50"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={passwordUpdateLoading}
                className="flex-1 bg-[#17283C] hover:bg-[#20B6A3] text-white text-sm font-bold py-3 rounded-xl shadow-md transition-colors disabled:opacity-60"
              >
                {passwordUpdateLoading ? 'Updating...' : 'Update Password & Continue'}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-3 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                Logout
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Admin Top Navigation Bar */}
      <section className="bg-white border-b border-gray-200 text-[#17283C] py-6 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Easy Way Documenting Logo"
              className="h-11 w-auto object-contain drop-shadow-xs"
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-['Poppins',sans-serif] flex items-center gap-2 text-[#17283C]">
                <span>Operations &amp; Analytics Dashboard</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Live Sync
                </span>
              </h1>
              <span className="text-xs text-[#5C6E82]">
                {signedInAdminEmail ? `${signedInAdminEmail} • ` : ''}
                {biSnapshot.kpis.totalSessions} Sessions • {visitorStats.totalPageViews} Legacy Hits • {enquiries.length} Enquiries
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={reloadData}
              disabled={isLoadingData}
              className="px-3.5 py-2 rounded-xl bg-[#F7F5F0] hover:bg-gray-200 text-[#17283C] border border-gray-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60"
              title="Reload latest records"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
              <span>{isLoadingData ? 'Syncing...' : 'Refresh'}</span>
            </button>

            <button
              onClick={exportEnquiriesToCSV}
              className="px-3.5 py-2 rounded-xl bg-[#20B6A3] hover:bg-[#1aa392] text-xs font-bold text-white flex items-center gap-1.5 transition-colors shadow-sm"
              title="Download Excel/CSV spreadsheet of filtered enquiries"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPasswordUpdateError('');
                setShowChangePasswordModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-gray-100 text-[#17283C] border border-gray-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Change Administrator Password"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#20B6A3]" />
              <span>Password</span>
            </button>

            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-semibold flex items-center gap-1 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {configToast && (
          <div
            role="status"
            className={`p-4 rounded-2xl flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2 ${
              configToast.type === 'success'
                ? 'bg-emerald-50 border border-emerald-300 text-emerald-900'
                : configToast.type === 'error'
                ? 'bg-rose-50 border border-rose-300 text-rose-900'
                : 'bg-blue-50 border border-blue-300 text-blue-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {configToast.type === 'error' ? (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              )}
              <span className="text-xs sm:text-sm font-semibold">{configToast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setConfigToast(null)}
              className="text-gray-400 hover:text-gray-700 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {dataError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-900 px-5 py-4 rounded-2xl text-xs shadow-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <strong className="block font-bold text-sm">Data Synchronization Notice</strong>
              <span className="block mt-0.5">{dataError}</span>
            </div>
          </div>
        )}

        {v3SchemaPending && (
          <div className="bg-amber-50/90 border border-amber-200 text-amber-950 px-5 py-3.5 rounded-2xl text-xs shadow-xs flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 shrink-0 text-[#F2A65A] mt-0.5" />
              <div>
                <strong className="font-bold">Visitor Compatibility Mode Active:</strong>{' '}
                <span>
                  Reading live &amp; historical visitors from <code className="px-1 py-0.5 bg-amber-100 rounded">page_views</code>.
                  Run <code className="px-1 py-0.5 bg-amber-100 rounded">supabase_migration_v3_analytics.sql</code> in Supabase SQL Editor for click events, scroll depth, campaigns &amp; full CRM audit logs.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setV3SchemaPending(false)}
              className="text-amber-700 hover:text-amber-950 p-1 shrink-0"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Primary Dashboard Navigation */}
        <div className="bg-white rounded-3xl p-3 sm:p-4 border border-gray-200/80 shadow-xs space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'live', label: `Live Visitors (~${biSnapshot.live.activeLast5MinCount})`, isLive: true },
                { id: 'traffic', label: 'Traffic Sources' },
                { id: 'clicks', label: 'Click Events' },
                { id: 'services', label: 'Service Analytics' },
                { id: 'behaviour', label: 'Visitors & Behaviour' },
                { id: 'enquiries', label: `Enquiries (${enquiries.length})` },
                { id: 'campaigns', label: 'Campaigns' },
                { id: 'bulk-email', label: 'Bulk Email (500+)' },
                { id: 'insights', label: 'Growth Insights' },
                { id: 'revenue', label: 'Revenue' },
                { id: 'export', label: 'Export' },
                { id: 'settings', label: 'Settings' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === item.id
                    ? 'bg-[#17283C] text-white shadow-sm'
                    : 'bg-[#F7F5F0]/80 text-[#5C6E82] hover:bg-gray-200 hover:text-[#17283C]'
                }`}
              >
                {'isLive' in item && item.isLive && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                )}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6E82] mr-1">
              Website CMS &amp; Inbox:
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('feedback')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'feedback'
                  ? 'bg-[#20B6A3] text-white'
                  : 'bg-gray-100 text-[#17283C] hover:bg-gray-200'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Testimonials ({feedbackList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('messages')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'messages'
                  ? 'bg-[#20B6A3] text-white'
                  : 'bg-gray-100 text-[#17283C] hover:bg-gray-200'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact Inbox ({contactMessages.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('config')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'config'
                  ? 'bg-[#20B6A3] text-white'
                  : 'bg-gray-100 text-[#17283C] hover:bg-gray-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Services &amp; Notification Settings ({dynamicServices.length})</span>
            </button>
          </div>
        </div>

        {/* Short Analytics Filter Bar for all Analytics Views */}
        {['overview', 'live', 'traffic', 'clicks', 'services', 'behaviour', 'campaigns', 'insights', 'revenue', 'export'].includes(activeTab) && (
          <DateRangeToolbar
            preset={datePreset}
            onPresetChange={setDatePreset}
            customRange={customRange}
            onCustomRangeChange={setCustomRange}
            includeTestTraffic={includeTestTraffic}
            onToggleTestTraffic={setIncludeTestTraffic}
            sourceFilter={analyticsSourceFilter}
            onSourceFilterChange={setAnalyticsSourceFilter}
            deviceFilter={analyticsDeviceFilter}
            onDeviceFilterChange={setAnalyticsDeviceFilter}
            serviceFilter={analyticsServiceFilter}
            onServiceFilterChange={setAnalyticsServiceFilter}
            onResetFilters={handleResetAnalyticsFilters}
            filteredSummary={`${biSnapshot.kpis.totalUniqueVisitors} visitors • ${biSnapshot.kpis.totalSessions} sessions • ${biSnapshot.kpis.totalEnquiries} enquiries`}
          />
        )}

        {isLoadingData && ['overview', 'live', 'traffic', 'clicks', 'services', 'behaviour', 'campaigns', 'insights', 'revenue', 'export', 'settings'].includes(activeTab) && (
          <AnalyticsLoadingSkeleton />
        )}

        {!isLoadingData && activeTab === 'overview' && (
          <AdminOverviewSection
            snapshot={biSnapshot}
            goals={biGoals}
            onViewTotalVisitors={() => {
              setTodayVisitorFilter('all');
              setTodayVisitorSearch('');
              setVisitorModalScope('total');
            }}
            onViewTodayVisitors={() => {
              setTodayVisitorFilter('all');
              setTodayVisitorSearch('');
              setVisitorModalScope('today');
            }}
          />
        )}
        {!isLoadingData && activeTab === 'live' && (
          <AdminLiveVisitorsSection snapshot={biSnapshot} />
        )}
        {!isLoadingData && activeTab === 'traffic' && (
          <AdminTrafficSection snapshot={biSnapshot} />
        )}
        {!isLoadingData && activeTab === 'clicks' && (
          <AdminClickEventsSection snapshot={biSnapshot} />
        )}
        {!isLoadingData && activeTab === 'services' && (
          <AdminServiceAnalyticsSection snapshot={biSnapshot} />
        )}
        {!isLoadingData && activeTab === 'behaviour' && (
          <AdminBehaviourSection snapshot={biSnapshot} />
        )}
        {!isLoadingData && activeTab === 'campaigns' && (
          <AdminCampaignManagerSection
            snapshot={biSnapshot}
            campaigns={biCampaigns}
            onCreateCampaign={handleCreateCampaign}
            onDeleteCampaign={handleDeleteCampaign}
          />
        )}
        {!isLoadingData && activeTab === 'bulk-email' && (
          <AdminBulkEmailSection
            enquiries={enquiries}
            contactMessages={contactMessages}
            visitorMatchedIds={new Set(biSessions.map((s) => s.visitorId))}
            preselectedRecipients={preselectedMailRecipients}
            onClearPreselected={() => setPreselectedMailRecipients([])}
            adminEmail={signedInAdminEmail || notifyEmailInput}
            onToast={showToast}
          />
        )}
        {!isLoadingData && activeTab === 'insights' && (
          <AdminGrowthInsightsSection
            insights={biInsights}
            insufficientData={biInsufficientData}
            onRefreshInsights={handleRefreshInsights}
            onUpdateStatus={handleUpdateInsightStatus}
          />
        )}
        {!isLoadingData && activeTab === 'revenue' && (
          <AdminRevenueSection snapshot={biSnapshot} />
        )}
        {!isLoadingData && activeTab === 'export' && (
          <AdminExportReportsSection snapshot={biSnapshot} onExportEnquiriesCsv={exportEnquiriesToCSV} />
        )}
        {!isLoadingData && activeTab === 'settings' && (
          <AdminAnalyticsSettingsSection
            settings={analyticsSettings}
            errorLogs={biErrorLogs}
            goals={biGoals}
            onSaveSettings={handleSaveAnalyticsSettings}
            onCreateGoal={handleCreateGoal}
            onPurgeData={handlePurgeAnalyticsData}
            onSendTestEventSuite={handleSendTestEventSuite}
          />
        )}

        {/* ======================================================== */}
        {/* SECTION 7: ENQUIRIES & LEADS PIPELINE CRM                */}
        {/* ======================================================== */}
        {activeTab === 'enquiries' && (
          <div className="space-y-6">

            {/* CRM & Conversion KPI Cards (Module 7) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                { label: 'Total Enquiries', value: enquiryKPIs.total, filter: 'All', accent: 'text-[#17283C] bg-white border-gray-200' },
                { label: 'New Enquiries', value: enquiryKPIs.newCount, filter: 'New enquiry', accent: 'text-blue-700 bg-blue-50/70 border-blue-200' },
                { label: 'Pending Leads', value: enquiryKPIs.pendingCount, filter: 'All', accent: 'text-indigo-700 bg-indigo-50/70 border-indigo-200' },
                { label: 'Follow-ups Due', value: enquiryKPIs.followUpsDue, filter: 'Follow-up required', accent: 'text-amber-700 bg-amber-50/70 border-amber-200' },
                { label: 'Confirmed', value: enquiryKPIs.confirmedCount, filter: 'Confirmed', accent: 'text-teal-700 bg-teal-50/70 border-teal-200' },
                { label: 'Lost Leads', value: enquiryKPIs.lostCount, filter: 'Lost / Not interested', accent: 'text-rose-700 bg-rose-50/70 border-rose-200' },
                { label: 'Conversion %', value: `${enquiryKPIs.conversionPct}%`, filter: 'All', accent: 'text-emerald-700 bg-emerald-50/70 border-emerald-200' },
                { label: 'Revenue (₹)', value: `₹${enquiryKPIs.confirmedRevenue.toLocaleString('en-IN')}`, filter: 'Confirmed', accent: 'text-[#17283C] bg-[#F7F5F0] border-gray-200' },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setStatusFilter(card.filter)}
                  className={`rounded-2xl p-3.5 border text-left transition-all hover:shadow-md ${card.accent} ${
                    statusFilter === card.filter && card.filter !== 'All' ? 'ring-2 ring-[#20B6A3]' : ''
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wide block opacity-80">
                    {card.label}
                  </span>
                  <span className="text-xl font-extrabold font-['Poppins',sans-serif] mt-1 block">
                    {card.value}
                  </span>
                </button>
              ))}
            </div>

            {/* Filter & Search Bar with Search by Name/Mobile + Category + Date Filters */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-100 space-y-4">
              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">

                {/* Search Input */}
                <div className="relative w-full lg:max-w-md">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by customer name, mobile number, ID, location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Dropdowns & Date Filters Row */}
                <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by Status"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold bg-white text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3] shadow-xs cursor-pointer"
                  >
                    <option value="All">All Lead Stages</option>
                    {PIPELINE_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    aria-label="Filter by Service Category"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold bg-white text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3] shadow-xs cursor-pointer"
                  >
                    <option value="All">All Categories</option>
                    <option value="Academic Documentation Formatting">Academic Documentation Formatting</option>
                    <option value="Full-Stack Development">Full-Stack Development</option>
                    <option value="Graphic Design">Graphic Design</option>
                    <option value="UI/UX & Digital Product Design">UI/UX &amp; Digital Product Design</option>
                  </select>

                  <select
                    value={customerTypeFilter}
                    onChange={(e) => setCustomerTypeFilter(e.target.value)}
                    aria-label="Filter by Client Type"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold bg-white text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3] shadow-xs cursor-pointer"
                  >
                    <option value="All">All Client Types</option>
                    {customerTypes.map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>

                  <input
                    type="date"
                    value={dateFromFilter}
                    onChange={(e) => setDateFromFilter(e.target.value)}
                    title="From Date"
                    className="px-2.5 py-2 rounded-xl border border-gray-200 text-xs bg-white text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3]"
                  />

                  <input
                    type="date"
                    value={dateToFilter}
                    onChange={(e) => setDateToFilter(e.target.value)}
                    title="To Date"
                    className="px-2.5 py-2 rounded-xl border border-gray-200 text-xs bg-white text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3]"
                  />

                  {(statusFilter !== 'All' ||
                    categoryFilter !== 'All' ||
                    customerTypeFilter !== 'All' ||
                    searchQuery !== '' ||
                    dateFromFilter !== '' ||
                    dateToFilter !== '') && (
                    <button
                      onClick={() => {
                        setStatusFilter('All');
                        setCategoryFilter('All');
                        setCustomerTypeFilter('All');
                        setSearchQuery('');
                        setDateFromFilter('');
                        setDateToFilter('');
                      }}
                      className="px-2.5 py-1.5 text-xs text-rose-600 hover:text-rose-800 font-semibold"
                    >
                      Reset
                    </button>
                  )}
                </div>

              </div>

              <div className="flex items-center justify-between text-xs text-[#5C6E82] pt-2 border-t border-gray-100">
                <span>
                  Showing <strong className="text-[#17283C]">{filteredEnquiries.length}</strong> of {enquiries.length} enquiries
                </span>
                <span className="text-[11px] text-[#20B6A3] font-medium">
                  Status changes update the database immediately.
                </span>
              </div>
            </div>

            {/* Enquiries Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#17283C]/5 border-b border-gray-200/80 text-[#17283C] font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-4 px-5">Enquiry ID / Date</th>
                      <th className="py-4 px-5">Customer &amp; Location</th>
                      <th className="py-4 px-5">Category &amp; Services</th>
                      <th className="py-4 px-5">Project Title</th>
                      <th className="py-4 px-5">Referral &amp; Deadline</th>
                      <th className="py-4 px-5">Status</th>
                      <th className="py-4 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredEnquiries.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-gray-400">
                          No project enquiries matched your filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredEnquiries.map((enq) => (
                        <tr key={enq.id} className="hover:bg-[#F7F5F0]/60 transition-colors">
                          {/* ID & Date */}
                          <td className="py-3.5 px-5 whitespace-nowrap">
                            <span className="font-bold text-[#17283C] font-mono block">
                              {enq.id}
                            </span>
                            <span className="text-[10px] text-gray-400">
                              {new Date(enq.submissionDate).toLocaleDateString()}
                            </span>
                          </td>

                          {/* Customer & Country/State */}
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-[#17283C]">
                                {enq.customer.name}
                              </span>
                              <span className="text-[9px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-medium">
                                {enq.customer.customerType}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#20B6A3] block">
                              {enq.customer.countryCode ? `${enq.customer.countryCode} ` : ''}{enq.customer.phone}
                            </span>
                            {(enq.customer.state || enq.customer.country) && (
                              <span className="text-[10px] text-[#5C6E82] flex items-center gap-1 mt-0.5">
                                <MapPin className="w-2.5 h-2.5 text-[#F2A65A] shrink-0" />
                                <span className="truncate max-w-[165px]">
                                  {[enq.customer.city, enq.customer.state, enq.customer.country].filter(Boolean).join(', ')}
                                </span>
                              </span>
                            )}
                          </td>

                          {/* Category & Services */}
                          <td className="py-3.5 px-5 max-w-[200px]">
                            <span className="text-[10px] uppercase font-bold text-[#5C6E82] block truncate">
                              {enq.selectedCategory}
                            </span>
                            <span className="text-xs text-[#17283C] line-clamp-1">
                              {enq.selectedServices.join(', ')}
                            </span>
                          </td>

                          {/* Project Title */}
                          <td className="py-3.5 px-5 max-w-[220px]">
                            <span className="font-medium text-[#17283C] line-clamp-2">
                              {enq.projectTitle}
                            </span>
                            {enq.files.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-[#20B6A3] font-semibold mt-0.5">
                                <FileText className="w-3 h-3" />
                                {enq.files.length} file(s) attached
                              </span>
                            )}
                          </td>

                          {/* Source & Confirmed Order Value / Follow-up */}
                          <td className="py-3.5 px-5 whitespace-nowrap">
                            <span className="font-semibold text-[#17283C] block">
                              {enq.lastTouchSource || enq.firstTouchSource || enq.referralSource || 'Direct'}
                            </span>
                            {enq.confirmedAmount !== undefined && enq.confirmedAmount > 0 ? (
                              <span className="text-[10px] font-bold text-emerald-700 block">
                                Order: ₹{enq.confirmedAmount.toLocaleString('en-IN')}
                              </span>
                            ) : enq.followUpDate ? (
                              <span className="text-[10px] text-amber-700 block">
                                Follow-up: {enq.followUpDate}
                              </span>
                            ) : (
                              <span className="text-[10px] text-gray-400 block">
                                {enq.utmCampaign ? `Camp: ${enq.utmCampaign}` : 'No follow-up date'}
                              </span>
                            )}
                          </td>

                          {/* Interactive 9-Stage Lead Pipeline Dropdown */}
                          <td className="py-3.5 px-5 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <select
                                aria-label={`Status for ${enq.id}`}
                                disabled={updatingStatusId === enq.id}
                                value={normalizePipelineStage(enq.status)}
                                onChange={(e) =>
                                  handleStatusChange(enq.id, e.target.value as EnquiryStatus)
                                }
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${getStatusBadgeClass(
                                  enq.status
                                )} focus:outline-none cursor-pointer disabled:opacity-60`}
                              >
                                {PIPELINE_STAGES.map((stage) => (
                                  <option key={stage} value={stage}>
                                    {stage}
                                  </option>
                                ))}
                              </select>
                              {updatingStatusId === enq.id && (
                                <span className="text-[10px] font-semibold text-[#20B6A3]">Saving...</span>
                              )}
                            </div>
                          </td>

                          {/* Action Buttons */}
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedEnquiry(enq)}
                                className="inline-flex items-center gap-1 bg-[#17283C] hover:bg-[#20B6A3] text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View / Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteEnquiry(enq)}
                                className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                                title={`Delete enquiry ${enq.id}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        

        {/* ======================================================== */}
        {/* TAB 3: FEEDBACK MODERATION & DIRECT ADD TESTIMONIAL       */}
        {/* ======================================================== */}
        {activeTab === 'feedback' && (
          <div className="space-y-6">
            {/* Feedback Success Toast */}
            {fbSuccessToast && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-4 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-semibold shadow-sm animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{fbSuccessToast}</span>
                </div>
                <button
                  onClick={() => setFbSuccessToast(null)}
                  className="text-gray-400 hover:text-gray-700 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Top Control Bar & Stats */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider bg-[#F2A65A]/15 text-[#d97c23] px-2.5 py-0.5 rounded-full">
                    <Star className="w-3 h-3 fill-current" />
                    <span>Testimonials &amp; Social Proof CMS</span>
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-['Poppins',sans-serif] text-[#17283C]">
                  Customer Testimonials &amp; Feedback Hub
                </h2>
                <p className="text-xs text-[#5C6E82] mt-0.5 max-w-xl">
                  Add client feedback received via WhatsApp, email, or phone. Moderate testimonials before they display on the public website.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddFeedbackForm(!showAddFeedbackForm)}
                  className="bg-[#20B6A3] hover:bg-[#1aa392] active:scale-95 text-white text-xs sm:text-sm font-bold px-5 py-3 rounded-xl shadow-md transition-all flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showAddFeedbackForm ? 'Close Form' : '+ Add Testimonial in Admin'}</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
                <span className="text-[11px] font-semibold text-[#5C6E82] block">Total Testimonials</span>
                <span className="text-2xl font-extrabold text-[#17283C] font-['Poppins',sans-serif] block mt-1">
                  {feedbackStats.total}
                </span>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
                <span className="text-[11px] font-semibold text-emerald-600 block">Published / Approved</span>
                <span className="text-2xl font-extrabold text-emerald-700 font-['Poppins',sans-serif] block mt-1">
                  {feedbackStats.approved}
                </span>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
                <span className="text-[11px] font-semibold text-amber-600 block">Pending Moderation</span>
                <span className="text-2xl font-extrabold text-amber-600 font-['Poppins',sans-serif] block mt-1">
                  {feedbackStats.pending}
                </span>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
                <span className="text-[11px] font-semibold text-[#F2A65A] block">Average Rating</span>
                <span className="text-2xl font-extrabold text-[#17283C] font-['Poppins',sans-serif] block mt-1 flex items-center justify-center gap-1">
                  <span>{feedbackStats.avgRating}</span>
                  <Star className="w-5 h-5 text-[#F2A65A] fill-current" />
                </span>
              </div>
            </div>

            {/* ADD FEEDBACK IN ADMIN FORM (EXPANDABLE) */}
            {showAddFeedbackForm && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md border-2 border-[#20B6A3]/30 space-y-5 animate-in fade-in zoom-in-98 duration-200">
                <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#20B6A3]/15 text-[#20B6A3] flex items-center justify-center font-bold">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-[#17283C]">
                        Add Client Testimonial / Feedback Directly
                      </h3>
                      <p className="text-xs text-[#5C6E82]">
                        Enter feedback received from WhatsApp, calls, or Google Reviews to feature on the live website.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setShowAddFeedbackForm(false)}
                    className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleAddFeedbackSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Customer Name */}
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Client Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Dr. K. Meenakshi / Priya S."
                        value={fbCustomerName}
                        onChange={(e) => setFbCustomerName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                    </div>

                    {/* Email / Organization */}
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Email / Organization <span className="text-gray-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. SRM University / priya@gmail.com"
                        value={fbEmail}
                        onChange={(e) => setFbEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                    </div>

                    {/* Service Used */}
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Service Provided
                      </label>
                      <input
                        type="text"
                        list="admin-dynamic-services-list"
                        placeholder="e.g. IEEE Conference Paper Formatting"
                        value={fbServiceUsed}
                        onChange={(e) => setFbServiceUsed(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                      <datalist id="admin-dynamic-services-list">
                        {dynamicServices.map((s) => (
                          <option key={s.id} value={s.name} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  {/* Ratings Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-[#F7F5F0]/50 p-4 rounded-2xl border border-gray-200/60">
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Overall Rating *
                      </label>
                      <select
                        value={fbOverallRating}
                        onChange={(e) => setFbOverallRating(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white font-bold text-amber-600 focus:ring-2 focus:ring-[#20B6A3]"
                      >
                        <option value={5}>5 ★★★★★ (Exceptional)</option>
                        <option value={4}>4 ★★★★☆ (Very Good)</option>
                        <option value={3}>3 ★★★☆☆ (Good)</option>
                        <option value={2}>2 ★★☆☆☆ (Fair)</option>
                        <option value={1}>1 ★☆☆☆☆ (Poor)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Quality Rating
                      </label>
                      <select
                        value={fbQualityRating}
                        onChange={(e) => setFbQualityRating(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white text-gray-700 focus:ring-2 focus:ring-[#20B6A3]"
                      >
                        <option value={5}>5/5 - Perfect Quality</option>
                        <option value={4}>4/5 - High Quality</option>
                        <option value={3}>3/5 - Average</option>
                        <option value={2}>2/5 - Fair</option>
                        <option value={1}>1/5 - Poor</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Delivery Speed
                      </label>
                      <select
                        value={fbDeliveryRating}
                        onChange={(e) => setFbDeliveryRating(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white text-gray-700 focus:ring-2 focus:ring-[#20B6A3]"
                      >
                        <option value={5}>5/5 - Lightning Fast</option>
                        <option value={4}>4/5 - On Time</option>
                        <option value={3}>3/5 - Acceptable</option>
                        <option value={2}>2/5 - Delayed</option>
                        <option value={1}>1/5 - Late</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Publication Status
                      </label>
                      <select
                        value={fbApprovalStatus}
                        onChange={(e) => setFbApprovalStatus(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white font-bold text-emerald-700 focus:ring-2 focus:ring-[#20B6A3]"
                      >
                        <option value="Approved">Approved (Live on Website)</option>
                        <option value="Pending">Pending (Draft / Unlisted)</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </div>

                  {/* Testimonial Quote */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      Customer Review / Testimonial *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="e.g. Exceptional formatting work on our thesis. All IEEE citations were correctly mapped and the final PDF looked publication-ready. Delivered within 24 hours!"
                      value={fbWhatLiked}
                      onChange={(e) => setFbWhatLiked(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                    />
                  </div>

                  {/* Suggestions / Internal Notes */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      Client Suggestions / Admin Notes <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Client requested quotation for next conference paper next month."
                      value={fbSuggestions}
                      onChange={(e) => setFbSuggestions(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddFeedbackForm(false)}
                      className="px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-semibold text-[#5C6E82] hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-[#20B6A3] hover:bg-[#1aa392] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Publish Testimonial to Live Website</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Filter & Search Bar */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative w-full sm:max-w-xs">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by client, service, review text..."
                  value={fbSearchQuery}
                  onChange={(e) => setFbSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                />
                {fbSearchQuery && (
                  <button
                    onClick={() => setFbSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {['All', 'Approved', 'Pending', 'Rejected'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFbStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      fbStatusFilter === status
                        ? 'bg-[#17283C] text-white shadow-sm'
                        : 'bg-gray-100 text-[#5C6E82] hover:bg-gray-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Testimonials List */}
            <div className="space-y-4">
              <div className="text-xs text-gray-400 flex items-center justify-between px-1">
                <span>Showing {filteredFeedback.length} of {feedbackList.length} testimonials</span>
              </div>

              {filteredFeedback.map((fb) => (
                <div
                  key={fb.id}
                  className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-3 hover:border-gray-300 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-[#17283C]">{fb.customerName}</span>
                      <span className="text-xs text-gray-500 ml-2">({fb.email})</span>
                      <span className="text-xs text-[#20B6A3] font-semibold block sm:inline sm:ml-3">
                        • {fb.serviceUsed}
                      </span>
                    </div>

                    {/* Moderation & Delete Controls */}
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${
                          fb.approvalStatus === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : fb.approvalStatus === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {fb.approvalStatus}
                      </span>

                      {fb.approvalStatus !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => handleFeedbackStatus(fb.id, 'Approved')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1 rounded-lg transition-colors"
                        >
                          Approve
                        </button>
                      )}

                      {fb.approvalStatus !== 'Rejected' && (
                        <button
                          type="button"
                          onClick={() => handleFeedbackStatus(fb.id, 'Rejected')}
                          className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-3 py-1 rounded-lg transition-colors"
                        >
                          Reject
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteFeedback(fb.id, fb.customerName)}
                        className="text-gray-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors ml-1"
                        title={`Delete feedback from "${fb.customerName}"`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#263445] leading-relaxed italic bg-[#F7F5F0]/60 p-3.5 rounded-xl border border-gray-100">
                    “{fb.whatLiked}”
                  </p>

                  {fb.suggestions && (
                    <div className="text-[11px] text-[#5C6E82] bg-gray-50 px-3 py-1.5 rounded-lg">
                      <strong>Notes/Suggestions:</strong> {fb.suggestions}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1 font-bold text-amber-600">
                        <span>Overall: {fb.overallRating}/5</span>
                        <Star className="w-3 h-3 fill-current" />
                      </span>
                      <span>Quality: <strong>{fb.qualityRating}/5</strong></span>
                      <span>Delivery: <strong>{fb.deliveryRating}/5</strong></span>
                    </div>
                    <span className="text-gray-400 font-mono">Date: {fb.submissionDate} • ID: {fb.id}</span>
                  </div>
                </div>
              ))}

              {filteredFeedback.length === 0 && (
                <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 text-gray-400">
                  <p className="text-sm font-semibold">No feedback matches your filter.</p>
                  <button
                    onClick={() => {
                      setFbSearchQuery('');
                      setFbStatusFilter('All');
                    }}
                    className="mt-2 text-xs text-[#20B6A3] underline"
                  >
                    Clear filter
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: CONTACT US INBOX                                  */}
        {/* ======================================================== */}
        {activeTab === 'messages' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-6">
            <div>
              <h2 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                Contact Us Inbox ({contactMessages.length})
              </h2>
              <p className="text-xs text-[#5C6E82]">
                Direct questions and quick enquiries sent through the Contact Us page.
              </p>
            </div>

            {contactMessages.length === 0 ? (
              <div className="py-12 text-center text-gray-400 text-xs">
                No contact messages received yet.
              </div>
            ) : (
              <div className="space-y-4">
                {contactMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-[#F7F5F0]/60 rounded-2xl p-5 border border-gray-200/80 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm text-[#17283C]">{msg.name}</span>
                        <span className="text-xs text-gray-500 ml-2">({msg.email})</span>
                        {msg.phone && (
                          <span className="text-xs text-[#20B6A3] font-semibold ml-2">
                            • {msg.phone}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold bg-white border border-gray-200 px-2.5 py-1 rounded-md text-[#17283C]">
                          {msg.serviceOfInterest}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteContactMessage(msg.id, msg.name)}
                          className="text-gray-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                          title="Delete message"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#263445] leading-relaxed bg-white p-3.5 rounded-xl border border-gray-100">
                      {msg.message}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500">
                      <span>Received: {new Date(msg.createdAt).toLocaleString()}</span>
                      <div className="flex items-center gap-2">
                        <a
                          href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: Easy Way Documenting - ${msg.serviceOfInterest}`)}`}
                          className="text-[#17283C] hover:text-[#20B6A3] font-semibold underline"
                        >
                          Reply via Email
                        </a>
                        {msg.phone && (
                          <a
                            href={`https://wa.me/${msg.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:underline font-semibold"
                          >
                            Chat on WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: DYNAMIC SERVICES & FORM DROPDOWNS MANAGEMENT      */}
        {/* ======================================================== */}
        {activeTab === 'config' && (
          <div className="space-y-8">
            {/* Header Banner & Reset Button */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider bg-[#20B6A3]/10 text-[#20B6A3] px-2.5 py-0.5 rounded-full">
                    <Sparkles className="w-3 h-3" />
                    <span>Real-Time Dynamic CMS</span>
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold font-['Poppins',sans-serif] text-[#17283C]">
                  Dynamic Services &amp; Form Dropdowns Manager
                </h2>
                <p className="text-xs text-[#5C6E82] mt-0.5 max-w-2xl">
                  Add or delete dropdown choices and service offerings. Any changes made here are immediately applied live on the Project Submission Form (<code>/submit</code>) and Services Catalog (<code>/services</code>).
                </p>
              </div>

              <button
                onClick={handleResetToDefaults}
                className="px-4 py-2.5 rounded-xl border border-gray-200 hover:border-rose-300 hover:bg-rose-50 text-xs font-semibold text-[#5C6E82] hover:text-rose-600 flex items-center gap-2 transition-all shrink-0"
                title="Restore initial 80 services and default form dropdown choices"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Factory Defaults</span>
              </button>
            </div>

            {/* ======================================================== */}
            {/* SECTION 0: SUBMISSION EMAIL & WHATSAPP API NOTIFICATIONS  */}
            {/* ======================================================== */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-['Poppins',sans-serif] text-[#17283C]">
                      Instant Email &amp; WhatsApp Notification Targets
                    </h3>
                    <p className="text-xs text-[#5C6E82]">
                      Every time a customer submits <code>/submit</code>, full project details and file lists are dispatched automatically to these channels.
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full self-start">
                  Auto-Dispatch Active
                </span>
              </div>

              <form onSubmit={handleSaveNotificationSettings} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Operations Alert Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={notifyEmailInput}
                    onChange={(e) => setNotifyEmailInput(e.target.value)}
                    placeholder="easywaydocumenting@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                    Operations WhatsApp Number (with 91) *
                  </label>
                  <input
                    type="text"
                    required
                    value={notifyWhatsAppInput}
                    onChange={(e) => setNotifyWhatsAppInput(e.target.value)}
                    placeholder="918667539573"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={savingNotifySettings}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-sm transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingNotifySettings ? 'Saving...' : 'Save Notification Targets'}</span>
                  </button>
                </div>
              </form>

              <div className="bg-[#F7F5F0] rounded-2xl p-4 border border-gray-200/80 text-xs text-[#263445] space-y-1">
                <div className="font-bold text-[#17283C] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#20B6A3]" />
                  <span>Protected Server-Side Delivery</span>
                </div>
                <p className="text-[11px] text-[#5C6E82] leading-relaxed">
                  Email and WhatsApp Business Cloud notifications are authenticated and dispatched on the secure server backend after enquiry storage verification.
                </p>
              </div>
            </div>

            {/* ======================================================== */}
            {/* SECTION 1: FORM DROPDOWNS MANAGER (ADD & DELETE)        */}
            {/* ======================================================== */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#20B6A3]" />
                <h3 className="text-base sm:text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                  Form Dropdown Choices (Submit Page)
                </h3>
              </div>
              <p className="text-xs text-[#5C6E82]">
                Customers choose from these dropdowns when submitting projects. Add new options below or click the <strong>×</strong> to delete obsolete ones.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* 1. Formatting Styles Dropdown */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#17283C]">Formatting Styles</span>
                        <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full">
                          {formattingStyles.length} options
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400">Step 2: Style Field</span>
                    </div>

                    <form onSubmit={handleAddStyle} className="flex gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="e.g. Oxford, Nature, Turabian..."
                        value={newStyleInput}
                        onChange={(e) => setNewStyleInput(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                      <button
                        type="submit"
                        className="bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                      {formattingStyles.map((style) => (
                        <span
                          key={style}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-100 text-[#17283C] border border-gray-200 group hover:border-rose-300 hover:bg-rose-50 transition-colors"
                        >
                          <span>{style}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteStyle(style)}
                            className="text-gray-400 group-hover:text-rose-600 hover:scale-125 transition-transform"
                            title={`Delete style "${style}"`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. Output Formats Dropdown */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#17283C]">Output Formats</span>
                        <span className="text-[10px] bg-teal-50 text-teal-700 font-bold px-2 py-0.5 rounded-full">
                          {outputFormats.length} options
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400">Step 2: Output Field</span>
                    </div>

                    <form onSubmit={handleAddOutputFormat} className="flex gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="e.g. LaTeX ZIP, Illustrator AI, EPS..."
                        value={newFormatInput}
                        onChange={(e) => setNewFormatInput(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                      <button
                        type="submit"
                        className="bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                      {outputFormats.map((format) => (
                        <span
                          key={format}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-100 text-[#17283C] border border-gray-200 group hover:border-rose-300 hover:bg-rose-50 transition-colors"
                        >
                          <span>{format}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteOutputFormat(format)}
                            className="text-gray-400 group-hover:text-rose-600 hover:scale-125 transition-transform"
                            title={`Delete format "${format}"`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3. Customer Types Dropdown */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#17283C]">Customer Types</span>
                        <span className="text-[10px] bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded-full">
                          {customerTypes.length} options
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400">Step 3: Profile Field</span>
                    </div>

                    <form onSubmit={handleAddCustomerType} className="flex gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="e.g. Startup Founder, Corporate Trainer..."
                        value={newCustomerTypeInput}
                        onChange={(e) => setNewCustomerTypeInput(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                      <button
                        type="submit"
                        className="bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                      {customerTypes.map((type) => (
                        <span
                          key={type}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-100 text-[#17283C] border border-gray-200 group hover:border-rose-300 hover:bg-rose-50 transition-colors"
                        >
                          <span>{type}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomerType(type)}
                            className="text-gray-400 group-hover:text-rose-600 hover:scale-125 transition-transform"
                            title={`Delete customer type "${type}"`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4. Referral Sources Dropdown */}
                <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#17283C]">Referral Sources</span>
                        <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-full">
                          {referralSources.length} options
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400">Step 3: Referral Field</span>
                    </div>

                    <form onSubmit={handleAddReferralSource} className="flex gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="e.g. Google Search, LinkedIn, YouTube..."
                        value={newReferralInput}
                        onChange={(e) => setNewReferralInput(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                      <button
                        type="submit"
                        className="bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                      {referralSources.map((source) => (
                        <span
                          key={source}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-100 text-[#17283C] border border-gray-200 group hover:border-rose-300 hover:bg-rose-50 transition-colors"
                        >
                          <span>{source}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteReferralSource(source)}
                            className="text-gray-400 group-hover:text-rose-600 hover:scale-125 transition-transform"
                            title={`Delete referral source "${source}"`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* ======================================================== */}
            {/* SECTION 2: DYNAMIC SERVICES MANAGER (ADD & DELETE)      */}
            {/* ======================================================== */}
            <div className="space-y-6 pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#20B6A3]" />
                  <h3 className="text-base sm:text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                    Dynamic Services Manager
                  </h3>
                </div>
                <span className="text-xs font-bold text-[#20B6A3] bg-[#20B6A3]/10 px-3 py-1 rounded-full">
                  {dynamicServices.length} Total Services Active
                </span>
              </div>
              <p className="text-xs text-[#5C6E82]">
                Publish new service capabilities or remove outdated services. Any service added here will show up under <code>/services</code> and in the <strong>Step 1: Service Selection</strong> multi-select picker on <code>/submit</code>.
              </p>

              {/* Add / Edit Service Form Card */}
              <div className={`bg-white rounded-3xl p-6 sm:p-8 shadow-sm border space-y-5 ${editingServiceId ? 'border-[#20B6A3] ring-2 ring-[#20B6A3]/20' : 'border-gray-100'}`}>
                <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#20B6A3]/15 text-[#20B6A3] flex items-center justify-center font-bold">
                      {editingServiceId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#17283C]">
                        {editingServiceId ? 'Edit Service Details' : 'Add New Service to Live Catalog'}
                      </h4>
                      <p className="text-[11px] text-gray-500">
                        {editingServiceId
                          ? 'Modify the service below and save to update the live website immediately.'
                          : 'Fill in service details to publish live on the website.'}
                      </p>
                    </div>
                  </div>
                  {editingServiceId && (
                    <button
                      type="button"
                      onClick={resetServiceForm}
                      className="text-xs font-semibold text-gray-500 hover:text-gray-800 px-3 py-1.5 rounded-lg border border-gray-200"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleCreateOrUpdateService} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Service Name */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Service Title / Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Scopus Paper Proofreading & Turnitin AI Checking"
                        value={newServiceName}
                        onChange={(e) => setNewServiceName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                    </div>

                    {/* Category Select */}
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Category *
                      </label>
                      <select
                        value={newServiceCategory}
                        onChange={(e) =>
                          setNewServiceCategory(e.target.value as ServiceCategoryId)
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-white font-medium text-[#17283C]"
                      >
                        <option value="academic">Academic Documentation Formatting</option>
                        <option value="webdev">Full-Stack Development</option>
                        <option value="graphic">Graphic Design</option>
                        <option value="uiux">UI/UX &amp; Digital Product Design</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Turnaround Time */}
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Expected Turnaround Time
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 24–48 hours, 12 hours Express, 2–3 Days"
                        value={newServiceTurnaround}
                        onChange={(e) => setNewServiceTurnaround(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                    </div>

                    {/* Features (comma separated) */}
                    <div>
                      <label className="block text-xs font-semibold text-[#17283C] mb-1">
                        Key Deliverables / Features (comma-separated)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Plagiarism Check, Native Grammar Review, IEEE formatting"
                        value={newServiceFeatures}
                        onChange={(e) => setNewServiceFeatures(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                      />
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-semibold text-[#17283C] mb-1">
                      Service Description
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Brief summary of how this service helps researchers, students, or designers..."
                      value={newServiceDesc}
                      onChange={(e) => setNewServiceDesc(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                    />
                  </div>

                  {/* Popular checkbox & Submit button */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#17283C]">
                      <input
                        type="checkbox"
                        checked={newServicePopular}
                        onChange={(e) => setNewServicePopular(e.target.checked)}
                        className="w-4 h-4 text-[#20B6A3] rounded border-gray-300 focus:ring-[#20B6A3]"
                      />
                      <span>🌟 Mark as Featured / Popular Service</span>
                    </label>

                    <button
                      type="submit"
                      className="bg-[#20B6A3] hover:bg-[#1aa392] text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                    >
                      {editingServiceId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      <span>{editingServiceId ? 'Save Service Changes' : 'Publish Service to Live Catalog'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Active Services List with Search & Category Filter */}
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* Search */}
                  <div className="relative w-full md:max-w-xs">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search active services..."
                      value={serviceSearchTerm}
                      onChange={(e) => setServiceSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] bg-[#F7F5F0]/50"
                    />
                    {serviceSearchTerm && (
                      <button
                        onClick={() => setServiceSearchTerm('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Category Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'all', label: 'All Services' },
                      { id: 'academic', label: 'Academic' },
                      { id: 'webdev', label: 'Full-Stack Dev' },
                      { id: 'graphic', label: 'Graphic Design' },
                      { id: 'uiux', label: 'UI/UX Product' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setServiceCategoryTab(tab.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          serviceCategoryTab === tab.id
                            ? 'bg-[#17283C] text-white shadow-sm'
                            : 'bg-gray-100 text-[#5C6E82] hover:bg-gray-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-gray-400 flex items-center justify-between px-1">
                  <span>Showing {filteredDynamicServices.length} of {dynamicServices.length} services</span>
                </div>

                {/* Service Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredDynamicServices.map((service) => (
                    <div
                      key={service.id}
                      className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:border-[#20B6A3]/40 transition-all flex flex-col justify-between space-y-3 group"
                    >
                      <div>
                        {/* Badges row */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              service.categoryId === 'academic'
                                ? 'bg-blue-50 text-blue-700'
                                : service.categoryId === 'graphic'
                                ? 'bg-amber-50 text-amber-700'
                                : service.categoryId === 'uiux'
                                ? 'bg-purple-50 text-purple-700'
                                : service.categoryId === 'webdev'
                                ? 'bg-cyan-50 text-cyan-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {service.category.split(' ')[0]}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {service.popular && (
                              <span className="text-[10px] font-bold bg-[#F2A65A]/15 text-[#d97c23] px-2 py-0.5 rounded-md flex items-center gap-0.5">
                                <Sparkles className="w-2.5 h-2.5" />
                                <span>Popular</span>
                              </span>
                            )}
                            <span className="text-[10px] text-gray-500 font-medium flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-md">
                              <Clock className="w-2.5 h-2.5 text-[#20B6A3]" />
                              <span>{service.turnaround}</span>
                            </span>
                          </div>
                        </div>

                        {/* Title */}
                        <h4 className="font-bold text-sm text-[#17283C] group-hover:text-[#20B6A3] transition-colors leading-snug">
                          {service.name}
                        </h4>

                        {/* Description */}
                        <p className="text-xs text-[#5C6E82] mt-1.5 line-clamp-2 leading-relaxed">
                          {service.description}
                        </p>

                        {/* Features chips */}
                        {service.features && service.features.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {service.features.slice(0, 3).map((f, idx) => (
                              <span
                                key={idx}
                                className="text-[10px] bg-[#F7F5F0] text-[#263445] px-2 py-0.5 rounded font-medium"
                              >
                                ✓ {f}
                              </span>
                            ))}
                            {service.features.length > 3 && (
                              <span className="text-[10px] text-gray-400 self-center">
                                +{service.features.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Footer with Feature Toggle, Edit & Delete Service buttons */}
                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleServicePopular(service)}
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg transition-colors ${
                            service.popular
                              ? 'bg-[#F2A65A]/15 text-[#d97c23] hover:bg-[#F2A65A]/25'
                              : 'text-gray-400 hover:text-amber-600 hover:bg-amber-50'
                          }`}
                          title={service.popular ? 'Remove from Home Featured list' : 'Feature on Home page'}
                        >
                          <Star className={`w-3.5 h-3.5 ${service.popular ? 'fill-current' : ''}`} />
                          <span>{service.popular ? 'Featured' : 'Feature'}</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleStartEditService(service)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#17283C] hover:text-[#20B6A3] hover:bg-gray-100 px-2.5 py-1 rounded-lg transition-colors"
                            title={`Edit "${service.name}"`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(service.id, service.name)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-colors"
                            title={`Delete service "${service.name}"`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {filteredDynamicServices.length === 0 && (
                  <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 text-gray-400">
                    <p className="text-sm font-semibold">No services match your search or filter.</p>
                    <button
                      onClick={() => {
                        setServiceSearchTerm('');
                        setServiceCategoryTab('all');
                      }}
                      className="mt-2 text-xs text-[#20B6A3] underline"
                    >
                      Clear search &amp; filters
                    </button>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

      </div>

      {/* ======================================================== */}
      {/* ENQUIRY DETAILS MODAL WITH EDITABLE STATUS & NOTES       */}
      {/* ======================================================== */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[92vh] overflow-y-auto space-y-6">
            <button
              onClick={() => setSelectedEnquiry(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono font-bold text-[#20B6A3] bg-[#20B6A3]/10 px-2.5 py-0.5 rounded-md">
                  {selectedEnquiry.id}
                </span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${getStatusBadgeClass(selectedEnquiry.status)}`}>
                  Current: {selectedEnquiry.status}
                </span>
              </div>
              <h2 className="text-xl font-bold font-['Poppins',sans-serif] text-[#17283C]">
                {selectedEnquiry.projectTitle}
              </h2>
              <span className="text-xs text-gray-400">
                Submitted on: {new Date(selectedEnquiry.submissionDate).toLocaleString()}
              </span>
            </div>

            {/* Editable Lead Pipeline Stage, Follow-up Date, Confirmed Order Value & Notes */}
            <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200/80 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#17283C] text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#F2A65A]" />
                  <span>Lead Pipeline, Revenue &amp; Follow-Up</span>
                </span>
                {modalSaveSuccess && (
                  <span className="text-emerald-700 font-semibold text-xs flex items-center gap-1 animate-pulse">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Saved successfully!</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#17283C] mb-1">
                    Pipeline Stage:
                  </label>
                  <select
                    value={normalizePipelineStage(modalStatus)}
                    onChange={(e) => setModalStatus(e.target.value as EnquiryStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 font-semibold text-xs bg-white text-[#17283C] focus:ring-2 focus:ring-[#20B6A3]"
                  >
                    {PIPELINE_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#17283C] mb-1">
                    Confirmed Order Value (₹):
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 2500"
                    value={modalConfirmedAmount}
                    onChange={(e) => setModalConfirmedAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:ring-2 focus:ring-[#20B6A3]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#17283C] mb-1">
                    Next Follow-Up Date:
                  </label>
                  <input
                    type="date"
                    value={modalFollowUpDate}
                    onChange={(e) => setModalFollowUpDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:ring-2 focus:ring-[#20B6A3]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#17283C] mb-1">
                    Follow-Up &amp; Internal Notes:
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Quotation sent ₹2,500; Waiting for draft"
                    value={modalAdminNotes}
                    onChange={(e) => setModalAdminNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:ring-2 focus:ring-[#20B6A3]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={savingModalUpdates}
                  onClick={handleSaveModalUpdates}
                  className="inline-flex items-center gap-1.5 bg-[#17283C] hover:bg-[#20B6A3] text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingModalUpdates ? 'Saving...' : 'Save Lead Updates'}</span>
                </button>
              </div>
            </div>

            {/* Source & Campaign Attribution Box */}
            <div className="bg-white rounded-2xl p-4 border border-gray-200/80 space-y-2 text-xs">
              <h3 className="font-bold text-[#17283C] text-xs uppercase tracking-wider">
                Campaign &amp; Attribution Tracking
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[#263445]">
                <div>
                  <span className="text-[10px] text-[#5C6E82] block">First-Touch Source</span>
                  <strong>{selectedEnquiry.firstTouchSource || 'Not captured'}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#5C6E82] block">Last-Touch Source</span>
                  <strong>{selectedEnquiry.lastTouchSource || 'Not captured'}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#5C6E82] block">UTM Campaign</span>
                  <strong>{selectedEnquiry.utmCampaign || 'None'}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#5C6E82] block">Self-Reported Source</span>
                  <strong>{selectedEnquiry.referralSource || 'None'}</strong>
                </div>
              </div>
              {modalLeadHistory.length > 0 && (
                <div className="pt-2 border-t border-gray-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-[#5C6E82] block">
                    Lead Activity History
                  </span>
                  <div className="max-h-24 overflow-y-auto space-y-1">
                    {modalLeadHistory.map((act) => (
                      <div key={act.id} className="text-[11px] text-[#5C6E82] flex justify-between gap-2">
                        <span>
                          {act.oldStatus ? `${act.oldStatus} → ` : ''}
                          <strong className="text-[#17283C]">{act.newStatus || act.actionType}</strong>
                          {act.confirmedAmount ? ` • ₹${act.confirmedAmount}` : ''}
                          {act.note ? ` — "${act.note}"` : ''}
                        </span>
                        <span className="shrink-0">{new Date(act.createdAt).toLocaleDateString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Customer Details Block */}
            <div className="bg-[#F7F5F0] rounded-2xl p-4 border border-gray-200/80 space-y-2 text-xs">
              <h3 className="font-bold text-[#17283C] text-xs uppercase tracking-wider">
                Customer &amp; Location Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#263445]">
                <div>Name: <strong>{selectedEnquiry.customer.name}</strong></div>
                <div>Customer Type: <strong>{selectedEnquiry.customer.customerType}</strong></div>
                <div>
                  Email: <a href={`mailto:${selectedEnquiry.customer.email}`} className="text-[#20B6A3] underline">{selectedEnquiry.customer.email}</a>
                </div>
                <div>
                  Phone / WhatsApp:{' '}
                  <a
                    href={`https://wa.me/${normalizeWhatsAppPhone(
                      `${selectedEnquiry.customer.countryCode || ''}${selectedEnquiry.customer.phone}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#20B6A3] underline"
                  >
                    {selectedEnquiry.customer.countryCode ? `${selectedEnquiry.customer.countryCode} ` : ''}
                    {selectedEnquiry.customer.phone}
                  </a>
                </div>
                {selectedEnquiry.customer.organization && (
                  <div>Institution / Company: <strong>{selectedEnquiry.customer.organization}</strong></div>
                )}
                {selectedEnquiry.customer.department && (
                  <div>Department: <strong>{selectedEnquiry.customer.department}</strong></div>
                )}
                {(selectedEnquiry.customer.city || selectedEnquiry.customer.state || selectedEnquiry.customer.country) && (
                  <div className="sm:col-span-2">
                    Location:{' '}
                    <strong>
                      {[selectedEnquiry.customer.city, selectedEnquiry.customer.state, selectedEnquiry.customer.country]
                        .filter(Boolean)
                        .join(', ')}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* Project Specs */}
            <div className="space-y-3 text-xs text-[#263445]">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Formatting Style</span>
                  <strong className="text-[#17283C]">{selectedEnquiry.formattingStyle}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Output Format</span>
                  <strong className="text-[#17283C]">{selectedEnquiry.preferredOutputFormat}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Expected Delivery</span>
                  <strong className="text-[#17283C]">{selectedEnquiry.expectedDelivery}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Budget</span>
                  <strong className="text-[#17283C]">{selectedEnquiry.budget || 'Not specified'}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Pages / Units</span>
                  <strong className="text-[#17283C]">{selectedEnquiry.numberOfPages || 'N/A'}</strong>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Referral</span>
                  <strong className="text-[#17283C]">{selectedEnquiry.referralSource || 'Direct'}</strong>
                </div>
              </div>

              <div>
                <span className="font-bold text-[#17283C] block mb-1">Requirements &amp; Instructions:</span>
                <p className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-xs leading-relaxed">
                  {selectedEnquiry.requirements}
                </p>
              </div>

              {selectedEnquiry.additionalInstructions && (
                <div>
                  <span className="font-bold text-[#17283C] block mb-1">Additional Instructions:</span>
                  <p className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-xs leading-relaxed">
                    {selectedEnquiry.additionalInstructions}
                  </p>
                </div>
              )}

              {selectedEnquiry.referenceLinks && (
                <div>
                  <span className="font-bold text-[#17283C] block mb-1">Reference Drive/Cloud Links:</span>
                  <a
                    href={selectedEnquiry.referenceLinks}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#20B6A3] underline flex items-center gap-1.5 break-all text-xs"
                  >
                    <span>{selectedEnquiry.referenceLinks}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              )}
            </div>

            {/* Uploaded Files Section */}
            <div className="space-y-3 border-t border-gray-100 pt-4">
              <h3 className="font-bold text-[#17283C] text-xs uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#20B6A3]" />
                <span>Uploaded Files ({selectedEnquiry.files.length})</span>
              </h3>

              {selectedEnquiry.files.length === 0 ? (
                <p className="text-xs text-gray-400 italic">No direct files attached to this enquiry.</p>
              ) : (
                <div className="space-y-2">
                  {selectedEnquiry.files.map((file) => (
                    <div
                      key={file.id}
                      className="bg-[#F7F5F0] p-3 rounded-xl border border-gray-200 flex items-center justify-between text-xs"
                    >
                      <div className="truncate">
                        <span className="font-semibold text-[#17283C] block truncate">{file.fileName}</span>
                        <span className="text-[10px] text-gray-500 capitalize">
                          {(file.fileSize / 1024).toFixed(1)} KB • {file.fileCategory.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={downloadingFileId === file.id}
                          onClick={() => handleDownloadFile(file)}
                          className="inline-flex items-center gap-1 bg-white hover:bg-gray-100 border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#17283C] transition-colors disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5 text-[#20B6A3]" />
                          <span>{downloadingFileId === file.id ? 'Preparing...' : 'Download'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingFileId === file.id}
                          onClick={() => handleDeleteSingleFile(selectedEnquiry, file)}
                          className="inline-flex items-center gap-1 bg-white hover:bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 transition-colors disabled:opacity-50"
                          title={`Delete ${file.fileName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Direct WhatsApp Messaging & Quick Response Templates */}
            <div className="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#17283C] text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-[#25D366] fill-current" />
                  <span>WhatsApp Direct Response Desk</span>
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                  Client: {selectedEnquiry.customer.countryCode ? `${selectedEnquiry.customer.countryCode} ` : ''}{selectedEnquiry.customer.phone}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={`https://wa.me/${normalizeWhatsAppPhone(
                    `${selectedEnquiry.customer.countryCode || ''}${selectedEnquiry.customer.phone}`
                  )}?text=${encodeURIComponent(
                    generateAdminReplyMessage('quotation', selectedEnquiry.customer.name, selectedEnquiry.id, selectedEnquiry.projectTitle, { quotationAmount: selectedEnquiry.budget?.replace(/[^0-9]/g, '') || '' })
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors shadow-sm"
                  title="Send pre-formatted formal quotation"
                >
                  <span>💬 Send Quotation</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <a
                  href={`https://wa.me/${normalizeWhatsAppPhone(
                    `${selectedEnquiry.customer.countryCode || ''}${selectedEnquiry.customer.phone}`
                  )}?text=${encodeURIComponent(
                    generateAdminReplyMessage('confirmation', selectedEnquiry.customer.name, selectedEnquiry.id, selectedEnquiry.projectTitle)
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                  title="Confirm order & schedule"
                >
                  <span>✅ Order Confirmed</span>
                </a>

                <a
                  href={`https://wa.me/${normalizeWhatsAppPhone(
                    `${selectedEnquiry.customer.countryCode || ''}${selectedEnquiry.customer.phone}`
                  )}?text=${encodeURIComponent(
                    generateAdminReplyMessage('in_progress', selectedEnquiry.customer.name, selectedEnquiry.id, selectedEnquiry.projectTitle)
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                  title="Update customer on progress"
                >
                  <span>⏳ In Progress</span>
                </a>

                <a
                  href={`https://wa.me/${normalizeWhatsAppPhone(
                    `${selectedEnquiry.customer.countryCode || ''}${selectedEnquiry.customer.phone}`
                  )}?text=${encodeURIComponent(
                    generateAdminReplyMessage('completed', selectedEnquiry.customer.name, selectedEnquiry.id, selectedEnquiry.projectTitle)
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                  title="Notify work completion & delivery"
                >
                  <span>🎉 Work Delivered</span>
                </a>

                <a
                  href={`https://wa.me/${normalizeWhatsAppPhone(
                    `${selectedEnquiry.customer.countryCode || ''}${selectedEnquiry.customer.phone}`
                  )}?text=${encodeURIComponent(
                    `Hello ${selectedEnquiry.customer.name}, regarding your Easy Way Documenting enquiry ${selectedEnquiry.id} for "${selectedEnquiry.projectTitle}":`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-white hover:bg-gray-100 text-[#17283C] border border-gray-300 text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <span>Open Custom Chat</span>
                </a>
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleDeleteEnquiry(selectedEnquiry)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Enquiry</span>
              </button>

              <button
                onClick={() => setSelectedEnquiry(null)}
                className="px-5 py-2.5 border border-gray-300 rounded-xl text-xs font-semibold text-[#17283C] hover:bg-gray-50"
              >
                Close Modal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CHANGE ADMIN PASSWORD MODAL                              */}
      {/* ======================================================== */}
      {showChangePasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#20B6A3]" />
                <h3 className="text-lg font-bold font-['Poppins',sans-serif] text-[#17283C]">
                  Change Admin Password
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowChangePasswordModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {passwordUpdateError && (
              <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl">
                {passwordUpdateError}
              </div>
            )}

            <form onSubmit={handleUpdateAdminPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                  New Strong Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Min 8 chars, upper, lower, number & symbol"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17283C] mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Re-enter new password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#20B6A3] text-sm bg-[#F7F5F0]/50"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChangePasswordModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordUpdateLoading}
                  className="px-5 py-2.5 rounded-xl bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {passwordUpdateLoading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Total / Today's Visitors & Contact Emails Modal */}
      {visitorModalScope && (() => {
        const isTodayScope = visitorModalScope === 'today';
        const now = new Date();
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        const scopeStartMs = isTodayScope
          ? todayStart.getTime()
          : biSnapshot.periodStart.getTime();

        const scopedVisitors = isTodayScope
          ? biSnapshot.todayVisitorsDetails
          : biSnapshot.allVisitorsDetails;

        const matchedIds = new Set(
          scopedVisitors
            .map((v) => v.matchedEnquiry?.id)
            .filter(Boolean) as string[]
        );

        const scopedUnlinkedEnquiries = enquiries.filter(
          (q) =>
            new Date(q.submissionDate).getTime() >= scopeStartMs &&
            !matchedIds.has(q.id)
        );
        const scopedContactMsgs = contactMessages.filter(
          (m) => new Date(m.createdAt).getTime() >= scopeStartMs
        );

        // Deduplicated list of ALL captured email IDs in this scope for 1-click Bulk Marketing
        const capturedEmailList: BulkEmailRecipient[] = [];
        const seenEmails = new Set<string>();
        const pushRecipient = (email?: string, name?: string, source?: string) => {
          const clean = (email || '').trim().toLowerCase();
          if (!clean || !clean.includes('@') || seenEmails.has(clean)) return;
          seenEmails.add(clean);
          capturedEmailList.push({ email: clean, name: name || undefined, source });
        };
        scopedVisitors.forEach((v) => {
          if (v.matchedEnquiry) {
            pushRecipient(
              v.matchedEnquiry.customer.email,
              v.matchedEnquiry.customer.name,
              v.matchedEnquiry.selectedCategory
            );
          }
        });
        scopedUnlinkedEnquiries.forEach((q) => {
          pushRecipient(q.customer.email, q.customer.name, q.selectedCategory);
        });
        scopedContactMsgs.forEach((m) => {
          pushRecipient(m.email, m.name, 'Contact Inbox');
        });

        const identifiedCount = scopedVisitors.filter((v) => Boolean(v.matchedEnquiry)).length;
        const anonymousCount = scopedVisitors.length - identifiedCount;
        const qLower = todayVisitorSearch.trim().toLowerCase();

        const filteredVisitors = scopedVisitors.filter((v) => {
          if (todayVisitorFilter === 'identified' && !v.matchedEnquiry) return false;
          if (todayVisitorFilter === 'anonymous' && v.matchedEnquiry) return false;
          if (!qLower) return true;
          const hay = [
            v.visitorId,
            v.trafficSource,
            v.utmCampaign,
            v.deviceType,
            v.browserFamily,
            v.landingPage,
            v.currentPage,
            v.matchedEnquiry?.customer.name,
            v.matchedEnquiry?.customer.email,
            v.matchedEnquiry?.customer.phone,
            v.matchedEnquiry?.selectedCategory,
            v.matchedEnquiry?.projectTitle,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return hay.includes(qLower);
        });

        const handleOpenBulkComposerWithCaptured = () => {
          setPreselectedMailRecipients(capturedEmailList);
          setVisitorModalScope(null);
          setActiveTab('bulk-email');
          showToast(
            `Loaded ${capturedEmailList.length} captured email ID(s) into Bulk Email Marketing.`,
            'info'
          );
        };

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17283C]/70 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[88vh] overflow-hidden shadow-2xl border border-gray-200 flex flex-col">
              {/* Header */}
              <div className="bg-[#17283C] text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold font-['Poppins',sans-serif] flex flex-wrap items-center gap-2">
                    <Users className="w-5 h-5 text-[#20B6A3]" />
                    <span>
                      {isTodayScope
                        ? "Today's Visitors & Contact Details"
                        : 'Total Visitors & Captured Email IDs'}
                    </span>
                    <span className="text-xs font-bold bg-white/10 text-[#F2A65A] px-2.5 py-0.5 rounded-full">
                      {scopedVisitors.length} Unique {isTodayScope ? 'Today' : 'in Period'}
                    </span>
                  </h2>
                  <p className="text-[11px] text-gray-300 mt-0.5">
                    Visitors who submitted an enquiry or contact form display their verified name, email &amp; details. Anonymous browsers never expose emails until submitted.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {capturedEmailList.length > 0 && (
                    <button
                      type="button"
                      onClick={handleOpenBulkComposerWithCaptured}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#20B6A3] hover:bg-[#199e8d] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Email All ({capturedEmailList.length})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setVisitorModalScope(null)}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                    aria-label="Close Visitors modal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Controls */}
              <div className="px-6 py-3.5 bg-[#F7F5F0]/80 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setTodayVisitorFilter('all')}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      todayVisitorFilter === 'all'
                        ? 'bg-[#17283C] text-white'
                        : 'bg-white text-[#5C6E82] border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    All Visitors ({scopedVisitors.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTodayVisitorFilter('identified')}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      todayVisitorFilter === 'identified'
                        ? 'bg-[#20B6A3] text-white'
                        : 'bg-white text-[#5C6E82] border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    With Email ({identifiedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTodayVisitorFilter('anonymous')}
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      todayVisitorFilter === 'anonymous'
                        ? 'bg-[#17283C] text-white'
                        : 'bg-white text-[#5C6E82] border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    Anonymous ({anonymousCount})
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search email, name, source, page..."
                    value={todayVisitorSearch}
                    onChange={(e) => setTodayVisitorSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-gray-200 bg-white text-xs text-[#17283C] focus:outline-none focus:ring-2 focus:ring-[#20B6A3]/40"
                  />
                </div>
              </div>

              {/* Visitor List */}
              <div className="p-6 overflow-y-auto space-y-4 flex-1">
                {filteredVisitors.length === 0 && scopedUnlinkedEnquiries.length === 0 && scopedContactMsgs.length === 0 ? (
                  <div className="text-center py-12 bg-[#F7F5F0]/50 rounded-2xl border border-dashed border-gray-200 text-xs text-[#5C6E82]">
                    No visitors match the current filter.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredVisitors.map((v) => {
                      const enq = v.matchedEnquiry;
                      return (
                        <div
                          key={v.visitorId}
                          className={`rounded-2xl p-4 border transition-colors ${
                            enq
                              ? 'bg-emerald-50/40 border-emerald-200'
                              : 'bg-white border-gray-200/80'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1.5">
                              {enq ? (
                                <>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-bold text-sm text-[#17283C]">
                                      {enq.customer.name}
                                    </span>
                                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      Email Captured • {enq.id}
                                    </span>
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadgeClass(
                                        enq.status
                                      )}`}
                                    >
                                      {normalizePipelineStage(enq.status)}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#263445]">
                                    <a
                                      href={`mailto:${enq.customer.email}`}
                                      className="inline-flex items-center gap-1 font-semibold text-[#20B6A3] hover:underline"
                                    >
                                      <Mail className="w-3.5 h-3.5" />
                                      <span>{enq.customer.email}</span>
                                    </a>
                                    <span className="inline-flex items-center gap-1">
                                      <Phone className="w-3.5 h-3.5 text-[#5C6E82]" />
                                      <span>
                                        {enq.customer.countryCode ? `${enq.customer.countryCode} ` : ''}
                                        {enq.customer.phone}
                                      </span>
                                    </span>
                                    {(enq.customer.city || enq.customer.state || enq.customer.organization) && (
                                      <span className="inline-flex items-center gap-1 text-[#5C6E82]">
                                        <MapPin className="w-3.5 h-3.5 text-[#F2A65A]" />
                                        <span>
                                          {[
                                            enq.customer.organization,
                                            enq.customer.city,
                                            enq.customer.state,
                                          ]
                                            .filter(Boolean)
                                            .join(' • ')}
                                        </span>
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-[#17283C]">
                                    <strong>Service:</strong> {enq.selectedCategory}
                                    {enq.selectedServices.length > 0
                                      ? ` (${enq.selectedServices.join(', ')})`
                                      : ''}
                                    {enq.projectTitle ? ` — ${enq.projectTitle}` : ''}
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-bold text-sm text-[#17283C]">
                                      Anonymous Visitor
                                    </span>
                                    <span className="text-[10px] font-mono bg-gray-100 text-[#5C6E82] px-2 py-0.5 rounded">
                                      ID: {v.visitorId.slice(0, 14)}
                                    </span>
                                    <span className="text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                                      No Form Submitted Yet (Email Unavailable)
                                    </span>
                                  </div>
                                </>
                              )}

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#5C6E82] pt-1">
                                <span>
                                  Source: <strong className="text-[#17283C]">{v.trafficSource}</strong>
                                  {v.utmCampaign ? ` (${v.utmCampaign})` : ''}
                                </span>
                                <span>
                                  Device: <strong className="text-[#17283C]">{v.deviceType}</strong> • {v.browserFamily}
                                </span>
                                <span>
                                  Pages: <strong className="text-[#17283C]">{v.landingPage}</strong> →{' '}
                                  <strong className="text-[#17283C]">{v.currentPage}</strong> ({v.pageViewsCount} views)
                                </span>
                                <span>
                                  Time: <strong className="text-[#17283C]">{v.engagementSeconds}s</strong>
                                </span>
                                <span>
                                  Last Active:{' '}
                                  <strong className="text-[#17283C]">
                                    {new Date(v.lastSeenAt).toLocaleString('en-IN')}
                                  </strong>
                                </span>
                              </div>
                            </div>

                            {enq && (
                              <div className="flex sm:flex-col items-end gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVisitorModalScope(null);
                                    setActiveTab('enquiries');
                                    setSelectedEnquiry(enq);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Open Lead</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPreselectedMailRecipients([
                                      { email: enq.customer.email, name: enq.customer.name, source: enq.selectedCategory },
                                    ]);
                                    setVisitorModalScope(null);
                                    setActiveTab('bulk-email');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#20B6A3]/10 hover:bg-[#20B6A3]/20 text-[#17283C] text-[11px] font-semibold cursor-pointer"
                                >
                                  <Send className="w-3 h-3 text-[#20B6A3]" />
                                  <span>Send Promo</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Additional enquiries / contact messages in this scope without a linked visitor session */}
                    {(scopedUnlinkedEnquiries.length > 0 || scopedContactMsgs.length > 0) &&
                      todayVisitorFilter !== 'anonymous' && (
                        <div className="pt-3 border-t border-gray-200 space-y-2.5">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#17283C]">
                            Captured Customer &amp; Contact Emails ({scopedUnlinkedEnquiries.length + scopedContactMsgs.length})
                          </h3>
                          {scopedUnlinkedEnquiries.map((q) => (
                            <div
                              key={q.id}
                              className="rounded-2xl p-4 bg-emerald-50/40 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <strong className="text-sm text-[#17283C]">{q.customer.name}</strong>
                                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                    Enquiry • {q.id}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 text-[#263445]">
                                  <a
                                    href={`mailto:${q.customer.email}`}
                                    className="font-semibold text-[#20B6A3] hover:underline"
                                  >
                                    {q.customer.email}
                                  </a>
                                  <span>{q.customer.phone}</span>
                                  <span>{q.selectedCategory}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setVisitorModalScope(null);
                                  setActiveTab('enquiries');
                                  setSelectedEnquiry(q);
                                }}
                                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17283C] hover:bg-[#20B6A3] text-white text-xs font-bold cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Open Lead</span>
                              </button>
                            </div>
                          ))}

                          {scopedContactMsgs.map((msg) => (
                            <div
                              key={msg.id}
                              className="rounded-2xl p-4 bg-blue-50/40 border border-blue-200 text-xs space-y-1"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <strong className="text-sm text-[#17283C]">{msg.name}</strong>
                                <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                                  Contact Form Message
                                </span>
                                <span className="text-[11px] text-[#5C6E82]">
                                  {new Date(msg.createdAt).toLocaleString('en-IN')}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-[#263445]">
                                <a
                                  href={`mailto:${msg.email}`}
                                  className="font-semibold text-[#20B6A3] hover:underline"
                                >
                                  {msg.email}
                                </a>
                                {msg.phone && <span>{msg.phone}</span>}
                                {msg.serviceOfInterest && <span>{msg.serviceOfInterest}</span>}
                              </div>
                              <p className="text-[#5C6E82] line-clamp-2">{msg.message}</p>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
export default AdminDashboard;
