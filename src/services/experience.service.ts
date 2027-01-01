import { api } from '../utils/request';

export type ExperienceStatus = 'DRAFT' | 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED';

export interface Experience {
    id: string;
    creatorId: string;
    creatorName: string;
    recipientName: string;
    recipientRelationship: string | null;
    occasion: string;
    /** Optional, e.g. "Thirty years", shown as "CELEBRATING THIRTY YEARS". */
    milestone?: string | null;
    /** Anniversaries: the date the couple got together, as an ISO date-time at midnight UTC. */
    togetherSince?: string | null;
    templateKey: string;
    heroImagePath: string | null;
    heroImageUrl?: string;
    /** Up to 6 extra "Our moments" photos (storage paths). */
    galleryImagePaths?: string[];
    /** Short-lived view links for the gallery photos, in order. */
    galleryImageUrls?: string[];
    heartfeltMessage: string;
    /** Optional; "{name}" is replaced with the recipient's name. */
    letterGreeting?: string | null;
    letterSignoff?: string | null;
    quoteText: string | null;
    /** Built-in tune key (see utils/birthdayTunes); null = no music. */
    musicKey?: string | null;
    selectedColor: string;
    themeMode: string;
    paymentPhone: string | null;
    paymentProvider: string | null;
    isPaymentSimulated: boolean;
    shareToken: string | null;
    status: ExperienceStatus;
    expiresAt: string | null;
    /** When payment was confirmed and the experience went live. */
    activatedAt?: string | null;
    /** First time the recipient opened the shared link; the letter is dated from this. */
    firstOpenedAt?: string | null;
    /** The recipient's heart (and optional thank-you note), if they've sent one. */
    recipientReplyAt?: string | null;
    recipientReplyMessage?: string | null;
    createdAt: string;
    updatedAt: string;
}

export type SharedExperience = Pick<
    Experience,
    | 'creatorName'
    | 'recipientName'
    | 'occasion'
    | 'milestone'
    | 'togetherSince'
    | 'templateKey'
    | 'heroImageUrl'
    | 'galleryImageUrls'
    | 'heartfeltMessage'
    | 'letterGreeting'
    | 'letterSignoff'
    | 'quoteText'
    | 'musicKey'
    | 'selectedColor'
    | 'themeMode'
    | 'createdAt'
    | 'activatedAt'
    | 'firstOpenedAt'
> & {
    recipientReply?: RecipientReply | null;
    /** True when the signed-in creator is viewing their own link: no "Make A Wish" reveal. */
    viewerIsCreator?: boolean;
};

export interface RecipientReply {
    message: string | null;
    repliedAt: string;
}

export type ExperienceDraftInput = Pick<
    Experience,
    | 'creatorName'
    | 'recipientName'
    | 'recipientRelationship'
    | 'occasion'
    | 'templateKey'
    | 'heartfeltMessage'
    | 'quoteText'
    | 'selectedColor'
    | 'themeMode'
    | 'paymentProvider'
> & {
    milestone?: string;
    /** YYYY-MM-DD, or '' to clear it. */
    togetherSince?: string;
    letterGreeting?: string;
    letterSignoff?: string;
    musicKey?: string;
    heroImagePath?: string;
    galleryImagePaths?: string[];
    paymentPhone?: string | null;
};

interface ExperienceResponse {
    status: string;
    data: {
        experience: Experience;
    };
}

interface ExperienceListResponse {
    status: string;
    data: {
        experiences: Experience[];
    };
}

interface SharedExperienceResponse {
    status: string;
    data: {
        experience: SharedExperience;
    };
}

interface ExperienceImageUploadResponse {
    status: string;
    data: {
        heroImagePath: string;
    };
}

export interface PaystackCheckout {
    reference: string;
    authorizationUrl: string;
}

export interface PaystackVerification {
    paymentStatus: 'SUCCESS' | 'PENDING' | 'FAILED';
}

const PENDING_PAYSTACK_CONTEXT_KEY = 'dle.pendingPaystackContext';

interface PendingPaystackContext {
    experienceId: string;
    reference: string;
}

interface PaystackCheckoutResponse {
    status: string;
    data: PaystackCheckout;
}

interface PaystackVerificationResponse {
    status: string;
    data: PaystackVerification;
}

export async function uploadExperienceImage(file: File): Promise<string> {
    const response = await api.post<ExperienceImageUploadResponse>('/experiences/images', file, {
        headers: { 'Content-Type': file.type },
    });
    return response.data.data.heroImagePath;
}

export async function deleteExperienceImage(heroImagePath: string): Promise<void> {
    await api.delete('/experiences/images', { data: { heroImagePath } });
}

export async function createExperienceDraft(draft: ExperienceDraftInput): Promise<Experience> {
    const response = await api.post<ExperienceResponse>('/experiences', draft);
    return response.data.data.experience;
}

export async function listExperienceDrafts(): Promise<Experience[]> {
    const response = await api.get<ExperienceListResponse>('/experiences');
    return response.data.data.experiences;
}

export async function deleteExperience(id: string): Promise<void> {
    await api.delete(`/experiences/${encodeURIComponent(id)}`);
}

export async function getExperienceDraft(id: string): Promise<Experience> {
    const response = await api.get<ExperienceResponse>(`/experiences/${encodeURIComponent(id)}`);
    return response.data.data.experience;
}

export async function updateExperienceDraft(
    id: string,
    draft: Partial<ExperienceDraftInput>
): Promise<Experience> {
    const response = await api.patch<ExperienceResponse>(`/experiences/${encodeURIComponent(id)}`, draft);
    return response.data.data.experience;
}

export async function initializeExperiencePayment(
    experienceId: string
): Promise<PaystackCheckout> {
    const response = await api.post<PaystackCheckoutResponse>(
        `/payments/paystack/experiences/${encodeURIComponent(experienceId)}/initialize`,
        {}
    );
    return response.data.data;
}

export function savePendingPaystackContext(experienceId: string, reference: string): void {
    const context: PendingPaystackContext = { experienceId, reference };
    window.sessionStorage.setItem(PENDING_PAYSTACK_CONTEXT_KEY, JSON.stringify(context));
}

export function getPendingPaystackExperienceId(reference: string): string | null {
    try {
        const storedContext = window.sessionStorage.getItem(PENDING_PAYSTACK_CONTEXT_KEY);
        if (!storedContext) return null;

        const parsed: unknown = JSON.parse(storedContext);
        if (typeof parsed !== 'object' || parsed === null) return null;

        const context = parsed as Record<string, unknown>;
        if (context.reference !== reference || typeof context.experienceId !== 'string') return null;
        return context.experienceId;
    } catch {
        return null;
    }
}

export function clearPendingPaystackContext(reference: string): void {
    if (getPendingPaystackExperienceId(reference)) {
        window.sessionStorage.removeItem(PENDING_PAYSTACK_CONTEXT_KEY);
    }
}

export async function verifyPaystackCallback(reference: string): Promise<PaystackVerification> {
    const response = await api.post<PaystackVerificationResponse>(
        '/payments/paystack/verify',
        { reference }
    );
    return response.data.data;
}

/** Sends (or replaces) the recipient's heart with an optional thank-you note. */
export async function sendExperienceReply(token: string, message: string): Promise<RecipientReply> {
    const response = await api.post<{ status: string; data: { reply: RecipientReply } }>(
        `/experiences/share/${encodeURIComponent(token)}/reply`,
        { message }
    );
    return response.data.data.reply;
}

export async function getSharedExperience(token: string): Promise<SharedExperience> {
    const response = await api.get<SharedExperienceResponse>(
        `/experiences/share/${encodeURIComponent(token)}`
    );
    return response.data.data.experience;
}
