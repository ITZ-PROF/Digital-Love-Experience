import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    createExperienceDraft,
    deleteExperience,
    deleteExperienceImage,
    ExperienceDraftInput,
    getExperienceDraft,
    getSharedExperience,
    initializeExperiencePayment,
    listExperienceDrafts,
    savePendingPaystackContext,
    sendExperienceReply,
    SharedExperience,
    uploadExperienceImage,
    verifyPaystackCallback,
} from '../services/experience.service';

export const experienceKeys = {
    all: ['experiences'] as const,
    list: (userId?: string) => ['experiences', userId] as const,
    detail: (id: string) => ['experience', id] as const,
    shared: (token: string) => ['sharedExperience', token] as const,
    paystackVerification: (reference: string) => ['paystackVerification', reference] as const,
};

/* ----------------------------------- Queries ----------------------------------- */

export const useExperiences = (userId?: string) => useQuery({
    queryKey: experienceKeys.list(userId),
    queryFn: listExperienceDrafts,
    enabled: Boolean(userId),
});

export const useExperience = (id: string, options: { enabled?: boolean } = {}) => useQuery({
    queryKey: experienceKeys.detail(id),
    queryFn: () => getExperienceDraft(id),
    enabled: Boolean(id) && (options.enabled ?? true),
});

export const useSharedExperience = (token: string) => useQuery({
    queryKey: experienceKeys.shared(token),
    queryFn: () => getSharedExperience(token),
    enabled: Boolean(token),
});

/** Verifying a payment has side effects on the backend, so it is never retried automatically. */
export const usePaystackVerification = (reference: string) => useQuery({
    queryKey: experienceKeys.paystackVerification(reference),
    queryFn: () => verifyPaystackCallback(reference),
    enabled: Boolean(reference),
    retry: false,
});

/* ---------------------------------- Mutations ---------------------------------- */

interface SaveExperienceDraftInput {
    draft: Omit<ExperienceDraftInput, 'heroImagePath' | 'galleryImagePaths'>;
    heroImageFile?: File | null;
    galleryImageFiles?: File[];
}

/**
 * Uploads the optional hero image and gallery photos, then creates the draft. If anything
 * fails, every image uploaded so far is deleted so no orphaned files are left in storage.
 */
export const useSaveExperienceDraft = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ draft, heroImageFile, galleryImageFiles = [] }: SaveExperienceDraftInput) => {
            const uploadedPaths: string[] = [];
            const upload = async (file: File) => {
                const path = await uploadExperienceImage(file);
                uploadedPaths.push(path);
                return path;
            };
            try {
                const heroImagePath = heroImageFile ? await upload(heroImageFile) : undefined;
                // One at a time keeps mobile uploads reliable and within the upload rate limit.
                const galleryImagePaths: string[] = [];
                for (const file of galleryImageFiles) {
                    galleryImagePaths.push(await upload(file));
                }
                return await createExperienceDraft({
                    ...draft,
                    ...(heroImagePath ? { heroImagePath } : {}),
                    ...(galleryImagePaths.length ? { galleryImagePaths } : {}),
                });
            } catch (error) {
                await Promise.all(uploadedPaths.map(async (path) => {
                    try {
                        await deleteExperienceImage(path);
                    } catch (cleanupError) {
                        console.error('Unable to remove the unreferenced experience image:', cleanupError);
                    }
                }));
                throw error;
            }
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: experienceKeys.all }),
    });
};

export const useDeleteExperience = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => deleteExperience(id),
        onSuccess: (_data, id) => {
            queryClient.removeQueries({ queryKey: experienceKeys.detail(id) });
            return queryClient.invalidateQueries({ queryKey: experienceKeys.all });
        },
    });
};

/** The recipient's heart + note; updates the cached shared experience so the page shows it as sent. */
export const useSendExperienceReply = (token: string) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (message: string) => sendExperienceReply(token, message),
        onSuccess: (reply) => {
            queryClient.setQueryData<SharedExperience>(
                experienceKeys.shared(token),
                (current) => (current ? { ...current, recipientReply: reply } : current)
            );
        },
    });
};

/** Starts Paystack checkout for a saved experience and redirects the browser to Paystack. */
export const useStartExperiencePayment = () => useMutation({
    mutationFn: (experienceId: string) => initializeExperiencePayment(experienceId),
    onSuccess: (checkout, experienceId) => {
        savePendingPaystackContext(experienceId, checkout.reference);
        window.location.assign(checkout.authorizationUrl);
    },
});
