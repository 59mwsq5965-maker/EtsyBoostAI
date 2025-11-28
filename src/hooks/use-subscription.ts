/**
 * Subscription Hooks for PayPal Integration
 *
 * Production-ready React hooks for managing user subscriptions using TanStack Query
 * and the generated SubscriptionORM data layer.
 *
 * @example
 * // Check current subscription status
 * const { subscription, isPremium, isLoading } = useSubscription();
 * if (isPremium) {
 *   console.log('User has active premium subscription');
 * }
 *
 * @example
 * // Create/Update subscription after PayPal payment
 * const updateSubscription = useUpdateSubscription();
 * updateSubscription.mutate(
 *   { tier: 'monthly', status: 'active' },
 *   {
 *     onSuccess: () => console.log('Subscription activated!')
 *   }
 * );
 */

import { useQuery, useMutation, useQueryClient, type UseQueryResult, type UseMutationResult } from '@tanstack/react-query';
import { SubscriptionORM, SubscriptionTier, SubscriptionStatus, type SubscriptionModel } from '@/components/data/orm/orm_subscription';
import { useCurrentUser } from './use-auth';

// ============================================================================
// Type Definitions
// ============================================================================

export interface SubscriptionInfo {
  id: string;
  userId: string;
  tier: 'free' | 'monthly' | 'yearly';
  status: 'active' | 'expired' | 'cancelled';
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateSubscriptionInput {
  tier: 'monthly' | 'yearly';
  status: 'active' | 'expired' | 'cancelled';
  startDate?: string;
  endDate?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Convert string tier to enum
 */
function tierToEnum(tier: 'free' | 'monthly' | 'yearly'): SubscriptionTier {
  switch (tier) {
    case 'free': return SubscriptionTier.Free;
    case 'monthly': return SubscriptionTier.Monthly;
    case 'yearly': return SubscriptionTier.Yearly;
    default: return SubscriptionTier.Free;
  }
}

/**
 * Convert enum tier to string
 */
function enumToTier(tier: SubscriptionTier): 'free' | 'monthly' | 'yearly' {
  switch (tier) {
    case SubscriptionTier.Free: return 'free';
    case SubscriptionTier.Monthly: return 'monthly';
    case SubscriptionTier.Yearly: return 'yearly';
    default: return 'free';
  }
}

/**
 * Convert string status to enum
 */
function statusToEnum(status: 'active' | 'expired' | 'cancelled'): SubscriptionStatus {
  switch (status) {
    case 'active': return SubscriptionStatus.Active;
    case 'expired': return SubscriptionStatus.Expired;
    case 'cancelled': return SubscriptionStatus.Cancelled;
    default: return SubscriptionStatus.Active;
  }
}

/**
 * Convert enum status to string
 */
function enumToStatus(status: SubscriptionStatus): 'active' | 'expired' | 'cancelled' {
  switch (status) {
    case SubscriptionStatus.Active: return 'active';
    case SubscriptionStatus.Expired: return 'expired';
    case SubscriptionStatus.Cancelled: return 'cancelled';
    default: return 'active';
  }
}

/**
 * Convert SubscriptionModel to SubscriptionInfo
 */
function modelToInfo(model: SubscriptionModel): SubscriptionInfo {
  return {
    id: model.id,
    userId: model.user_id,
    tier: enumToTier(model.tier),
    status: enumToStatus(model.status),
    startDate: model.start_date,
    endDate: model.end_date,
    createdAt: model.create_time,
    updatedAt: model.update_time,
  };
}

/**
 * Check if subscription is active and not expired
 */
function isSubscriptionActive(subscription: SubscriptionInfo | null): boolean {
  if (!subscription) return false;

  // Must have active status
  if (subscription.status !== 'active') return false;

  // If there's an end date, check if it's in the future
  if (subscription.endDate) {
    const endTime = parseInt(subscription.endDate, 10) * 1000; // Convert to milliseconds
    const now = Date.now();
    if (endTime < now) return false;
  }

  return true;
}

/**
 * Check if user has premium access
 */
function hasPremiumAccess(subscription: SubscriptionInfo | null): boolean {
  if (!subscription) return false;
  if (!isSubscriptionActive(subscription)) return false;
  return subscription.tier === 'monthly' || subscription.tier === 'yearly';
}

// ============================================================================
// Hook 1: useSubscription - Get current user's subscription
// ============================================================================

/**
 * Get current user's subscription status
 * Returns subscription info and premium access flag
 */
export function useSubscription(): UseQueryResult<SubscriptionInfo | null, Error> & {
  isPremium: boolean;
  isActive: boolean;
} {
  const { data: user, isAuthenticated } = useCurrentUser();

  const queryResult = useQuery({
    queryKey: ['subscription', user?.id],
    queryFn: async (): Promise<SubscriptionInfo | null> => {
      if (!user) return null;

      const subscriptionOrm = SubscriptionORM.getInstance();

      // Get subscription by user ID
      const subscriptions = await subscriptionOrm.getSubscriptionByUserId(user.id);

      if (!subscriptions || subscriptions.length === 0) {
        // No subscription found, create a default free subscription
        const newSubscription: Partial<SubscriptionModel> = {
          user_id: user.id,
          tier: SubscriptionTier.Free,
          status: SubscriptionStatus.Active,
          start_date: Math.floor(Date.now() / 1000).toString(),
          end_date: null,
        };

        const created = await subscriptionOrm.insertSubscription([newSubscription as SubscriptionModel]);

        if (created && created.length > 0) {
          return modelToInfo(created[0]);
        }

        return null;
      }

      return modelToInfo(subscriptions[0]);
    },
    enabled: isAuthenticated && Boolean(user),
    staleTime: 1 * 60 * 1000, // 1 minute - check frequently for subscription changes
    retry: false,
  });

  const subscription = queryResult.data ?? null;

  return {
    ...queryResult,
    isPremium: hasPremiumAccess(subscription),
    isActive: isSubscriptionActive(subscription),
  };
}

// ============================================================================
// Hook 2: useUpdateSubscription - Update subscription after PayPal payment
// ============================================================================

/**
 * Update user's subscription after PayPal payment
 * Creates or updates subscription with new tier and status
 */
export function useUpdateSubscription(): UseMutationResult<
  SubscriptionInfo,
  Error,
  UpdateSubscriptionInput
> {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();

  return useMutation({
    mutationFn: async (input: UpdateSubscriptionInput): Promise<SubscriptionInfo> => {
      if (!user) {
        throw new Error('You must be logged in to update subscription');
      }

      const subscriptionOrm = SubscriptionORM.getInstance();

      // Get existing subscription
      const existing = await subscriptionOrm.getSubscriptionByUserId(user.id);

      // Calculate dates
      const startDate = input.startDate || Math.floor(Date.now() / 1000).toString();
      let endDate = input.endDate;

      // Auto-calculate end date if not provided
      if (!endDate && input.status === 'active') {
        const startTime = parseInt(startDate, 10);
        if (input.tier === 'monthly') {
          // Add 30 days
          endDate = (startTime + (30 * 24 * 60 * 60)).toString();
        } else if (input.tier === 'yearly') {
          // Add 365 days
          endDate = (startTime + (365 * 24 * 60 * 60)).toString();
        }
      }

      if (existing && existing.length > 0) {
        // Update existing subscription
        const updated: SubscriptionModel = {
          ...existing[0],
          tier: tierToEnum(input.tier),
          status: statusToEnum(input.status),
          start_date: startDate,
          end_date: endDate || null,
        };

        const result = await subscriptionOrm.setSubscriptionByUserId(user.id, updated);

        if (!result || result.length === 0) {
          throw new Error('Failed to update subscription');
        }

        return modelToInfo(result[0]);
      } else {
        // Create new subscription
        const newSubscription: Partial<SubscriptionModel> = {
          user_id: user.id,
          tier: tierToEnum(input.tier),
          status: statusToEnum(input.status),
          start_date: startDate,
          end_date: endDate || null,
        };

        const created = await subscriptionOrm.insertSubscription([newSubscription as SubscriptionModel]);

        if (!created || created.length === 0) {
          throw new Error('Failed to create subscription');
        }

        return modelToInfo(created[0]);
      }
    },
    onSuccess: (data) => {
      // Invalidate subscription query to trigger refetch
      queryClient.invalidateQueries({ queryKey: ['subscription', user?.id] });
    },
  });
}

// ============================================================================
// Hook 3: useCancelSubscription - Cancel active subscription
// ============================================================================

/**
 * Cancel user's active subscription
 * Sets status to cancelled but preserves access until end date
 */
export function useCancelSubscription(): UseMutationResult<SubscriptionInfo, Error, void> {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();

  return useMutation({
    mutationFn: async (): Promise<SubscriptionInfo> => {
      if (!user) {
        throw new Error('You must be logged in to cancel subscription');
      }

      const subscriptionOrm = SubscriptionORM.getInstance();

      // Get existing subscription
      const existing = await subscriptionOrm.getSubscriptionByUserId(user.id);

      if (!existing || existing.length === 0) {
        throw new Error('No active subscription found');
      }

      const current = existing[0];

      // Update to cancelled status
      const updated: SubscriptionModel = {
        ...current,
        status: SubscriptionStatus.Cancelled,
      };

      const result = await subscriptionOrm.setSubscriptionByUserId(user.id, updated);

      if (!result || result.length === 0) {
        throw new Error('Failed to cancel subscription');
      }

      return modelToInfo(result[0]);
    },
    onSuccess: (data) => {
      // Invalidate subscription query to trigger refetch
      queryClient.invalidateQueries({ queryKey: ['subscription', user?.id] });
    },
  });
}

// Export helper functions for external use
export { isSubscriptionActive, hasPremiumAccess };
