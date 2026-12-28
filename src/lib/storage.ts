import { supabase, isSupabaseConfigured } from './supabaseClient';

export interface Customer {
  id: string;
  name: string;
  email: string;
  countryCode?: string;
  phone: string;
  organization?: string;
  department?: string;
  city?: string;
  state?: string;
  country?: string;
  customerType:
    | 'Student'
    | 'Faculty'
    | 'Research Scholar'
    | 'Other'
    | 'Institution'
    | 'Business'
    | 'Individual';
  createdAt: string;
}

export interface UploadedFileRecord {
  id: string;
  enquiryId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileCategory: 'raw_content' | 'reference_template' | 'additional_ref';
  storagePath?: string;
  dataUrl?: string;
  uploadedAt: string;
}

export interface StagedUploadInput {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  category: 'raw_content' | 'reference_template' | 'additional_ref';
}

export const PIPELINE_STAGES = [
  'New enquiry',
  'Contacted',
  'Follow-up required',
  'Quotation sent',
  'Negotiation',
  'Confirmed',
  'Work in progress',
  'Completed',
  'Lost / Not interested',
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export type EnquiryStatus =
  | PipelineStage
  | 'New'
  | 'Under Review'
  | 'Quotation Sent'
  | 'In Progress'
  | 'Cancelled';

export const normalizePipelineStage = (rawStatus?: string): PipelineStage => {
  switch ((rawStatus || '').trim()) {
    case 'New':
    case 'New enquiry':
      return 'New enquiry';
    case 'Contacted':
      return 'Contacted';
    case 'Under Review':
    case 'Follow-up required':
      return 'Follow-up required';
    case 'Quotation Sent':
    case 'Quotation sent':
      return 'Quotation sent';
    case 'Negotiation':
      return 'Negotiation';
    case 'Confirmed':
      return 'Confirmed';
    case 'In Progress':
    case 'Work in progress':
      return 'Work in progress';
    case 'Completed':
      return 'Completed';
    case 'Cancelled':
    case 'Lost / Not interested':
      return 'Lost / Not interested';
    default:
      return 'New enquiry';
  }
};

export const toLegacyDbStatus = (status: EnquiryStatus): string => {
  const stage = normalizePipelineStage(status);
  switch (stage) {
    case 'New enquiry':
      return 'New';
    case 'Contacted':
      return 'Contacted';
    case 'Follow-up required':
      return 'Under Review';
    case 'Quotation sent':
    case 'Negotiation':
      return 'Quotation Sent';
    case 'Confirmed':
    case 'Work in progress':
      return 'In Progress';
    case 'Completed':
      return 'Completed';
    case 'Lost / Not interested':
      return 'Cancelled';
  }
};

const LEGACY_STAGE_TAG_RE = /\n?\[Stage:\s*([^\]]+)\]\s*$/i;

export const extractLegacyStageAndCleanNotes = (
  rawStatus?: string,
  rawNotes?: string | null
): { status: PipelineStage; adminNotes?: string } => {
  const text = rawNotes || '';
  const match = text.match(LEGACY_STAGE_TAG_RE);
  const taggedStage = match?.[1]?.trim();
  const cleanedNotes = text.replace(LEGACY_STAGE_TAG_RE, '').trim();
  return {
    status: taggedStage ? normalizePipelineStage(taggedStage) : normalizePipelineStage(rawStatus),
    adminNotes: cleanedNotes || undefined,
  };
};

export const stripLegacyStageTag = (notes?: string | null): string =>
  (notes || '').replace(LEGACY_STAGE_TAG_RE, '').trim();

export interface LeadActivityRecord {
  id: string;
  enquiryId: string;
  actionType: string;
  oldStatus?: string;
  newStatus?: string;
  confirmedAmount?: number;
  followUpDate?: string;
  note?: string;
  actorEmail?: string;
  createdAt: string;
}

export interface ProjectEnquiry {
  id: string; // e.g. EWD-2026-8942
  customerId: string;
  customer: Customer;
  selectedCategory: string;
  selectedServices: string[];
  projectTitle: string;
  requirements: string;
  numberOfPages?: string;
  formattingStyle: string;
  expectedDelivery: string;
  preferredOutputFormat: string;
  additionalInstructions?: string;
  referenceLinks?: string;
  budget?: string;
  referralSource?: string;
  files: UploadedFileRecord[];
  submissionDate: string;
  status: EnquiryStatus;
  adminNotes?: string;
  visitorId?: string;
  sessionId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  firstTouchSource?: string;
  lastTouchSource?: string;
  confirmedAmount?: number;
  followUpDate?: string;
  isTest?: boolean;
}

export interface CustomerFeedback {
  id: string;
  customerName: string;
  email: string;
  serviceUsed: string;
  overallRating: number; // 1-5
  qualityRating: number; // 1-5
  deliveryRating: number; // 1-5
  whatLiked: string;
  suggestions?: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  submissionDate: string;
}

export interface ContactMessageInput {
  name: string;
  email: string;
  phone?: string;
  serviceOfInterest: string;
  message: string;
}

export interface ContactMessageRecord extends ContactMessageInput {
  id: string;
  createdAt: string;
}

const ENQUIRY_FILES_BUCKET = 'enquiry-files';

export const mapRowToEnquiry = (row: any): ProjectEnquiry => {
  const { status, adminNotes } = extractLegacyStageAndCleanNotes(row.status, row.admin_notes);
  return {
    id: row.id,
    customerId: row.customer_id || `CUST-${row.id}`,
    customer: {
      id: row.customer_id || `CUST-${row.id}`,
      name: row.customer_name || '',
      email: row.customer_email || '',
      countryCode: row.country_code || undefined,
      phone: row.customer_phone || '',
      organization: row.organization || undefined,
      department: row.department || undefined,
      city: row.city || undefined,
      state: row.state || undefined,
      country: row.country || undefined,
      customerType: (row.customer_type as Customer['customerType']) || 'Individual',
      createdAt: row.created_at || new Date().toISOString(),
    },
    selectedCategory: row.selected_category || '',
    selectedServices: Array.isArray(row.selected_services) ? row.selected_services : [],
    projectTitle: row.project_title || '',
    requirements: row.requirements || '',
    numberOfPages: row.number_of_pages || undefined,
    formattingStyle: row.formatting_style || '',
    expectedDelivery: row.expected_delivery || '',
    preferredOutputFormat: row.preferred_format || '',
    additionalInstructions: row.additional_instructions || undefined,
    referenceLinks: row.reference_links || undefined,
    budget: row.budget || undefined,
    referralSource: row.referral_source || undefined,
    files: Array.isArray(row.files) ? row.files : [],
    submissionDate: row.created_at || new Date().toISOString(),
    status,
    adminNotes,
    visitorId: row.visitor_id || undefined,
    sessionId: row.session_id || undefined,
    utmSource: row.utm_source || undefined,
    utmMedium: row.utm_medium || undefined,
    utmCampaign: row.utm_campaign || undefined,
    utmContent: row.utm_content || undefined,
    utmTerm: row.utm_term || undefined,
    firstTouchSource: row.first_touch_source || undefined,
    lastTouchSource: row.last_touch_source || undefined,
    confirmedAmount:
      row.confirmed_amount !== null && row.confirmed_amount !== undefined
        ? Number(row.confirmed_amount)
        : undefined,
    followUpDate: row.follow_up_date || undefined,
    isTest: Boolean(row.is_test),
  };
};

const mapRowToFeedback = (row: any): CustomerFeedback => ({
  id: row.id,
  customerName: row.customer_name || '',
  email: row.email || '',
  serviceUsed: row.service_used || '',
  overallRating: Number(row.overall_rating) || 5,
  qualityRating: Number(row.quality_rating) || 5,
  deliveryRating: Number(row.delivery_rating) || 5,
  whatLiked: row.what_liked || '',
  suggestions: row.suggestions || undefined,
  approvalStatus: (row.approval_status as CustomerFeedback['approvalStatus']) || 'Pending',
  submissionDate: row.created_at || new Date().toISOString().split('T')[0],
});

const sanitizeFileName = (name: string): string => {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
};

/**
 * Fetch all project enquiries from Supabase (Admin only)
 */
export const getStoredEnquiries = async (): Promise<ProjectEnquiry[]> => {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase environment variables are not configured.');
  }

  const { data, error } = await supabase
    .from('project_enquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to fetch enquiries from database.');
  }

  return (data || []).map(mapRowToEnquiry);
};

export interface SaveEnquiryResult {
  success: boolean;
  enquiryId: string;
  uploadedFiles: UploadedFileRecord[];
  submissionDate?: string;
  error?: string;
}

/**
 * Save a new project enquiry and upload attached files to private Supabase Storage
 */
export const saveProjectEnquiry = async (
  enquiryData: Omit<ProjectEnquiry, 'id' | 'submissionDate' | 'status'>,
  stagedUploads: StagedUploadInput[] = []
): Promise<SaveEnquiryResult> => {
  if (!isSupabaseConfigured) {
    return {
      success: false,
      enquiryId: '',
      uploadedFiles: [],
      error: 'Database service is not configured yet.',
    };
  }

  try {
    const timestamp = Date.now().toString().slice(-4);
    const randomTwo = Math.floor(10 + Math.random() * 90);
    const generatedId = `EWD-${new Date().getFullYear()}-${timestamp}${randomTwo}`;
    const submissionDate = new Date().toISOString();

    // 1. Upload all staged files securely to Supabase Storage bucket 'enquiry-files'
    const uploadedFileRecords: UploadedFileRecord[] = [];

    for (const item of stagedUploads) {
      const safeName = sanitizeFileName(item.name);
      const storagePath = `${generatedId}/${item.category}/${Date.now()}_${safeName}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(ENQUIRY_FILES_BUCKET)
        .upload(storagePath, item.file, {
          cacheControl: '3600',
          upsert: false,
          contentType: item.type || 'application/octet-stream',
        });

      if (uploadError) {
        console.error('File upload error:', uploadError);
        const isBucketMissing = uploadError.message?.toLowerCase().includes('bucket not found');
        return {
          success: false,
          enquiryId: '',
          uploadedFiles: [],
          error: isBucketMissing
            ? 'File upload storage bucket is not initialized yet. Please contact the administrator.'
            : `File upload failed for "${item.name}": ${uploadError.message}`,
        };
      }

      uploadedFileRecords.push({
        id: item.id,
        enquiryId: generatedId,
        fileName: item.name,
        fileSize: item.size,
        fileType: item.type,
        fileCategory: item.category,
        storagePath: uploadData.path,
        uploadedAt: submissionDate,
      });
    }

    const safeProjectTitle =
      (enquiryData.projectTitle || '').trim() ||
      `${enquiryData.selectedServices[0] || enquiryData.selectedCategory} Enquiry`;
    const safeRequirements =
      (enquiryData.requirements || '').trim() || 'No additional requirement details provided.';
    const safeFormattingStyle = (enquiryData.formattingStyle || '').trim() || 'Standard';
    const safeExpectedDelivery = (enquiryData.expectedDelivery || '').trim() || 'To be discussed';
    const safePreferredFormat =
      (enquiryData.preferredOutputFormat || '').trim() || 'Standard Delivery';

    const baseRow = {
      id: generatedId,
      customer_id: enquiryData.customerId,
      customer_name: enquiryData.customer.name,
      customer_email: enquiryData.customer.email,
      customer_phone: enquiryData.customer.phone,
      organization: enquiryData.customer.organization || null,
      customer_type: enquiryData.customer.customerType,
      selected_category: enquiryData.selectedCategory,
      selected_services: enquiryData.selectedServices,
      project_title: safeProjectTitle,
      requirements: safeRequirements,
      number_of_pages: enquiryData.numberOfPages || null,
      formatting_style: safeFormattingStyle,
      expected_delivery: safeExpectedDelivery,
      preferred_format: safePreferredFormat,
      additional_instructions: enquiryData.additionalInstructions || null,
      reference_links: enquiryData.referenceLinks || null,
      budget: enquiryData.budget || null,
      referral_source: enquiryData.referralSource || null,
      files: uploadedFileRecords,
      status: 'New',
      admin_notes: null,
      created_at: submissionDate,
    };

    // 2. Insert project enquiry row into Supabase PostgreSQL (with attribution & location columns)
    let { error: insertError } = await supabase.from('project_enquiries').insert([
      {
        ...baseRow,
        country_code: enquiryData.customer.countryCode || '+91',
        department: enquiryData.customer.department || null,
        city: enquiryData.customer.city || null,
        state: enquiryData.customer.state || null,
        country: enquiryData.customer.country || null,
        visitor_id: enquiryData.visitorId || null,
        session_id: enquiryData.sessionId || null,
        utm_source: enquiryData.utmSource || null,
        utm_medium: enquiryData.utmMedium || null,
        utm_campaign: enquiryData.utmCampaign || null,
        utm_content: enquiryData.utmContent || null,
        utm_term: enquiryData.utmTerm || null,
        first_touch_source: enquiryData.firstTouchSource || null,
        last_touch_source: enquiryData.lastTouchSource || null,
        is_test: Boolean(enquiryData.isTest),
      },
    ]);

    // Safe fallback if v2 columns have not been applied yet on Supabase so submissions still succeed
    if (
      insertError &&
      (insertError.code === '42703' ||
        insertError.message?.toLowerCase().includes('column') ||
        insertError.message?.toLowerCase().includes('schema cache'))
    ) {
      const locationMeta = [
        enquiryData.customer.department ? `Department: ${enquiryData.customer.department}` : null,
        enquiryData.customer.city ? `City: ${enquiryData.customer.city}` : null,
        enquiryData.customer.state ? `State: ${enquiryData.customer.state}` : null,
        enquiryData.customer.country ? `Country: ${enquiryData.customer.country}` : null,
      ]
        .filter(Boolean)
        .join(' | ');

      const combinedNotes = [enquiryData.additionalInstructions, locationMeta]
        .filter(Boolean)
        .join('\n');

      const retry = await supabase.from('project_enquiries').insert([
        {
          ...baseRow,
          customer_phone: enquiryData.customer.countryCode
            ? `${enquiryData.customer.countryCode} ${enquiryData.customer.phone}`
            : enquiryData.customer.phone,
          additional_instructions: combinedNotes || null,
        },
      ]);
      insertError = retry.error;
    }

    if (insertError) {
      console.error('Supabase insert error:', insertError);
      return {
        success: false,
        enquiryId: '',
        uploadedFiles: [],
        error: `Failed to save enquiry: ${insertError.message}`,
      };
    }

    // 3. Also record each uploaded file in the dedicated `uploaded_files` table
    if (uploadedFileRecords.length > 0) {
      const { error: filesTableError } = await supabase.from('uploaded_files').insert(
        uploadedFileRecords.map((f) => ({
          id: f.id,
          enquiry_id: generatedId,
          file_name: f.fileName,
          file_size: f.fileSize,
          file_type: f.fileType,
          file_category: f.fileCategory,
          storage_path: f.storagePath || '',
          created_at: submissionDate,
        }))
      );
      if (filesTableError) {
        console.warn('uploaded_files table insert warning:', filesTableError.message);
      }
    }

    return {
      success: true,
      enquiryId: generatedId,
      uploadedFiles: uploadedFileRecords,
      submissionDate,
    };
  } catch (error: any) {
    console.error('Error saving project enquiry:', error);
    return {
      success: false,
      enquiryId: '',
      uploadedFiles: [],
      error: error?.message || 'Failed to submit enquiry',
    };
  }
};

/**
 * Update enquiry status and optional admin notes (Admin only)
 */
export const updateEnquiryStatus = async (
  id: string,
  newStatus: EnquiryStatus,
  adminNotes?: string
): Promise<{ ok: boolean; error?: string }> => {
  return updateEnquiryLeadDetails(id, { status: newStatus, adminNotes });
};

export interface LeadUpdateInput {
  status?: EnquiryStatus;
  adminNotes?: string;
  confirmedAmount?: number | null;
  followUpDate?: string | null;
  oldStatus?: string;
  actorEmail?: string;
  activityNote?: string;
}

const isMissingColumnError = (err: any) =>
  Boolean(err && (err.code === '42703' || err.message?.toLowerCase().includes('column')));

const isStatusCheckConstraintError = (err: any) =>
  Boolean(
    err &&
      (err.code === '23514' ||
        err.message?.toLowerCase().includes('chk_enquiry_status_valid') ||
        err.message?.toLowerCase().includes('check constraint'))
  );

export const updateEnquiryLeadDetails = async (
  id: string,
  updates: LeadUpdateInput
): Promise<{ ok: boolean; error?: string }> => {
  if (!isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const updatePayload: Record<string, any> = {};
  if (updates.status !== undefined) updatePayload.status = updates.status;
  if (updates.adminNotes !== undefined) {
    updatePayload.admin_notes = stripLegacyStageTag(updates.adminNotes);
  }
  if (updates.confirmedAmount !== undefined) updatePayload.confirmed_amount = updates.confirmedAmount;
  if (updates.followUpDate !== undefined) updatePayload.follow_up_date = updates.followUpDate || null;

  const runUpdate = async (payload: Record<string, any>) =>
    supabase.from('project_enquiries').update(payload).eq('id', id).select('id');

  let { data: updatedRows, error } = await runUpdate(updatePayload);

  // Fallback 1: Legacy DB missing v3 columns (`confirmed_amount`, `follow_up_date`)
  if (error && isMissingColumnError(error)) {
    const corePayload: Record<string, any> = {};
    if (updates.status !== undefined) corePayload.status = updates.status;
    if (updates.adminNotes !== undefined) corePayload.admin_notes = stripLegacyStageTag(updates.adminNotes);
    const retry = await runUpdate(corePayload);
    updatedRows = retry.data;
    error = retry.error;
  }

  // Fallback 2: Legacy DB `chk_enquiry_status_valid` constraint rejects v3 9-stage names
  if (error && isStatusCheckConstraintError(error) && updates.status !== undefined) {
    let baseNotes = updates.adminNotes;
    if (baseNotes === undefined) {
      const existing = await supabase
        .from('project_enquiries')
        .select('admin_notes')
        .eq('id', id)
        .maybeSingle();
      baseNotes = existing.data?.admin_notes || '';
    }
    const cleanBase = stripLegacyStageTag(baseNotes);
    const stageTag = `[Stage: ${normalizePipelineStage(updates.status)}]`;
    const taggedNotes = cleanBase ? `${cleanBase}\n${stageTag}` : stageTag;

    const legacyPayload: Record<string, any> = {
      status: toLegacyDbStatus(updates.status),
      admin_notes: taggedNotes,
    };
    const legacyRetry = await runUpdate(legacyPayload);
    updatedRows = legacyRetry.data;
    error = legacyRetry.error;
  }

  if (error) {
    console.error('Failed to update enquiry lead details:', error);
    return { ok: false, error: error.message };
  }

  if (!updatedRows || updatedRows.length === 0) {
    return {
      ok: false,
      error:
        'Database did not update this enquiry (row missing or Supabase UPDATE RLS policy blocked it). Please sign out and log back in as Admin.',
    };
  }

  // Record audit trail entry in lead_activity (best-effort if v3 migration ran)
  try {
    await supabase.from('lead_activity').insert([
      {
        id: `la-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        enquiry_id: id,
        action_type: updates.status !== updates.oldStatus ? 'status_change' : 'lead_update',
        old_status: updates.oldStatus || null,
        new_status: updates.status || null,
        confirmed_amount: updates.confirmedAmount ?? null,
        follow_up_date: updates.followUpDate || null,
        note: updates.activityNote || updates.adminNotes || null,
        actor_email: updates.actorEmail || null,
      },
    ]);
  } catch {
    // Ignore if table not created yet
  }

  return { ok: true };
};

export const fetchLeadActivity = async (enquiryId?: string): Promise<LeadActivityRecord[]> => {
  if (!isSupabaseConfigured) return [];
  let query = supabase
    .from('lead_activity')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (enquiryId) {
    query = query.eq('enquiry_id', enquiryId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map((row: any) => ({
    id: row.id,
    enquiryId: row.enquiry_id,
    actionType: row.action_type || 'lead_update',
    oldStatus: row.old_status || undefined,
    newStatus: row.new_status || undefined,
    confirmedAmount:
      row.confirmed_amount !== null && row.confirmed_amount !== undefined
        ? Number(row.confirmed_amount)
        : undefined,
    followUpDate: row.follow_up_date || undefined,
    note: row.note || undefined,
    actorEmail: row.actor_email || undefined,
    createdAt: row.created_at || new Date().toISOString(),
  }));
};

export const deleteProjectEnquiry = async (
  id: string,
  files: UploadedFileRecord[] = []
): Promise<{ ok: boolean; error?: string }> => {
  if (!isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const paths = files.map((f) => f.storagePath).filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    await supabase.storage.from(ENQUIRY_FILES_BUCKET).remove(paths);
  }

  const { error } = await supabase.from('project_enquiries').delete().eq('id', id);
  if (error) {
    console.error('Failed to delete enquiry:', error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
};

export const deleteSingleEnquiryFile = async (
  enquiry: ProjectEnquiry,
  fileToRemove: UploadedFileRecord
): Promise<{ ok: boolean; updatedFiles: UploadedFileRecord[]; error?: string }> => {
  if (!isSupabaseConfigured) {
    return { ok: false, updatedFiles: enquiry.files, error: 'Supabase is not configured.' };
  }

  if (fileToRemove.storagePath) {
    await supabase.storage.from(ENQUIRY_FILES_BUCKET).remove([fileToRemove.storagePath]);
  }

  await supabase.from('uploaded_files').delete().eq('id', fileToRemove.id);

  const updatedFiles = enquiry.files.filter((f) => f.id !== fileToRemove.id);
  const { error } = await supabase
    .from('project_enquiries')
    .update({ files: updatedFiles })
    .eq('id', enquiry.id);

  if (error) {
    return { ok: false, updatedFiles: enquiry.files, error: error.message };
  }
  return { ok: true, updatedFiles };
};

/**
 * Securely download a private file directly via Supabase authenticated Blob download
 * (with temporary Signed URL fallback) so browsers save the exact file without popup blocks.
 */
export const downloadEnquiryFile = async (
  storagePath: string,
  fileName: string
): Promise<{ ok: boolean; error?: string }> => {
  if (!isSupabaseConfigured || !storagePath) {
    return { ok: false, error: 'File storage path not available.' };
  }

  try {
    const { data: blob, error } = await supabase.storage
      .from(ENQUIRY_FILES_BUCKET)
      .download(storagePath);

    if (!error && blob) {
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      return { ok: true };
    }

    // Fallback to temporary signed URL
    const { data: signedData, error: signedError } = await supabase.storage
      .from(ENQUIRY_FILES_BUCKET)
      .createSignedUrl(storagePath, 300, { download: fileName || true });

    if (signedError || !signedData?.signedUrl) {
      return {
        ok: false,
        error: signedError?.message || error?.message || 'Unable to download file.',
      };
    }

    window.open(signedData.signedUrl, '_blank', 'noopener,noreferrer');
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Download failed.' };
  }
};

export const getFileDownloadUrl = async (
  storagePath: string,
  fileName?: string
): Promise<{ url: string | null; error?: string }> => {
  if (!isSupabaseConfigured || !storagePath) {
    return { url: null, error: 'File storage path not available.' };
  }

  const { data, error } = await supabase.storage
    .from(ENQUIRY_FILES_BUCKET)
    .createSignedUrl(storagePath, 300, {
      download: fileName || true,
    });

  if (error) {
    console.error('Failed to generate signed download URL:', error);
    return { url: null, error: error.message };
  }

  return { url: data?.signedUrl || null };
};

/**
 * Fetch only Approved testimonials for public display (excludes customer email)
 */
export const getPublicApprovedFeedback = async (): Promise<CustomerFeedback[]> => {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('customer_feedback')
    .select(
      'id, customer_name, service_used, overall_rating, quality_rating, delivery_rating, what_liked, suggestions, approval_status, created_at'
    )
    .eq('approval_status', 'Approved')
    .order('created_at', { ascending: false });

  if (error) {
    if (error.code === 'PGRST205') {
      console.warn('Supabase tables not created yet — run supabase_setup.sql in Supabase SQL Editor.');
    } else {
      console.error('Failed to load approved feedback:', error.message);
    }
    return [];
  }

  return (data || []).map(mapRowToFeedback);
};

/**
 * Subscribe to live Approved testimonials updates via Supabase Realtime and window focus
 */
export const subscribeApprovedFeedback = (
  onUpdate: (items: CustomerFeedback[]) => void
): (() => void) => {
  let active = true;
  const refresh = () => {
    getPublicApprovedFeedback().then((items) => {
      if (active) onUpdate(items);
    });
  };

  refresh();

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', refresh);
  }

  let channel: ReturnType<typeof supabase.channel> | null = null;
  if (isSupabaseConfigured) {
    channel = supabase
      .channel(`approved-feedback-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'customer_feedback' },
        () => {
          refresh();
        }
      )
      .subscribe();
  }

  return () => {
    active = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('focus', refresh);
    }
    if (channel) {
      supabase.removeChannel(channel);
    }
  };
};

/**
 * Fetch all testimonials for Admin moderation
 */
export const getStoredFeedback = async (): Promise<CustomerFeedback[]> => {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('customer_feedback')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to load admin feedback:', error);
    return [];
  }

  return (data || []).map(mapRowToFeedback);
};

/**
 * Save customer feedback (defaults to Pending for moderation unless specified by Admin)
 */
export const saveCustomerFeedback = async (
  feedbackData: Omit<CustomerFeedback, 'id' | 'submissionDate' | 'approvalStatus'>,
  approvalStatus: 'Pending' | 'Approved' | 'Rejected' = 'Pending'
): Promise<{ success: boolean; id: string; record?: CustomerFeedback; error?: string }> => {
  if (!isSupabaseConfigured) {
    return { success: false, id: '', error: 'Supabase is not configured.' };
  }

  try {
    const id = `FB-${Date.now().toString().slice(-6)}`;
    const submissionDate = new Date().toISOString().split('T')[0];

    const { error } = await supabase.from('customer_feedback').insert([
      {
        id,
        customer_name: feedbackData.customerName,
        email: feedbackData.email,
        service_used: feedbackData.serviceUsed,
        overall_rating: feedbackData.overallRating,
        quality_rating: feedbackData.qualityRating,
        delivery_rating: feedbackData.deliveryRating,
        what_liked: feedbackData.whatLiked,
        suggestions: feedbackData.suggestions || null,
        approval_status: approvalStatus,
        created_at: submissionDate,
      },
    ]);

    if (error) {
      console.error('Error saving feedback:', error);
      return { success: false, id: '', error: error.message };
    }

    return {
      success: true,
      id,
      record: {
        ...feedbackData,
        id,
        approvalStatus,
        submissionDate,
      },
    };
  } catch (e: any) {
    console.error(e);
    return { success: false, id: '', error: e?.message || 'Failed to save feedback.' };
  }
};

export const updateFeedbackApproval = async (
  id: string,
  status: 'Approved' | 'Rejected' | 'Pending'
): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;

  const { error } = await supabase
    .from('customer_feedback')
    .update({ approval_status: status })
    .eq('id', id);

  if (error) {
    console.error('Failed to update feedback status:', error);
    return false;
  }
  return true;
};

export const deleteCustomerFeedback = async (id: string): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;

  const { error } = await supabase
    .from('customer_feedback')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Failed to delete feedback:', error);
    return false;
  }
  return true;
};

/**
 * Save a Contact Us page message to Supabase
 */
export const saveContactMessage = async (
  data: ContactMessageInput
): Promise<{ success: boolean; error?: string }> => {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Database connection is not configured.' };
  }

  const id = `MSG-${Date.now().toString().slice(-6)}`;
  const { error } = await supabase.from('contact_messages').insert([
    {
      id,
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      service_of_interest: data.serviceOfInterest,
      message: data.message,
    },
  ]);

  if (error) {
    console.error('Failed to save contact message:', error);
    return { success: false, error: error.message };
  }
  return { success: true };
};

export const getContactMessages = async (): Promise<ContactMessageRecord[]> => {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to load contact messages:', error);
    return [];
  }

  return (data || []).map((row: any) => ({
    id: row.id,
    name: row.name || '',
    email: row.email || '',
    phone: row.phone || undefined,
    serviceOfInterest: row.service_of_interest || 'General Enquiry',
    message: row.message || '',
    createdAt: row.created_at || new Date().toISOString(),
  }));
};

export const deleteContactMessage = async (id: string): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;

  const { error } = await supabase.from('contact_messages').delete().eq('id', id);
  if (error) {
    console.error('Failed to delete contact message:', error);
    return false;
  }
  return true;
};
