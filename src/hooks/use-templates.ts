import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { TemplateORM, type TemplateModel } from '@/components/data/orm/orm_template';
import { APP_CONFIG } from '@/sdk/core/global';

// ============================================================================
// Type Definitions
// ============================================================================

export interface CreateTemplateInput {
  name: string;
  toneStyle: string;
  customInstructions?: string;
}

export interface UpdateTemplateInput {
  id: string;
  name: string;
  toneStyle: string;
  customInstructions?: string;
}

export interface TemplateSettings {
  customInstructions?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

function getORM(): TemplateORM {
  return TemplateORM.getInstance();
}

function getUserId(): string {
  const userId = APP_CONFIG.userId;
  if (!userId) {
    throw new Error('User ID not available. Please ensure you are logged in.');
  }
  return userId;
}

// ============================================================================
// Hook 1: useTemplates - Get all templates for current user
// ============================================================================

export function useTemplates(): UseQueryResult<TemplateModel[], Error> {
  return useQuery({
    queryKey: ['templates'],
    queryFn: async (): Promise<TemplateModel[]> => {
      const userId = getUserId();
      const orm = getORM();
      const templates = await orm.getTemplateByUserId(userId);
      return templates;
    },
  });
}

// ============================================================================
// Hook 2: useCreateTemplate - Create a new template
// ============================================================================

export function useCreateTemplate(): UseMutationResult<
  TemplateModel,
  Error,
  CreateTemplateInput
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateTemplateInput): Promise<TemplateModel> => {
      if (!input.name?.trim()) {
        throw new Error('Template name is required');
      }

      if (!input.toneStyle?.trim()) {
        throw new Error('Tone/style is required');
      }

      const userId = getUserId();
      const orm = getORM();

      const settings: TemplateSettings = {
        customInstructions: input.customInstructions,
      };

      const templateData: Partial<TemplateModel> = {
        user_id: userId,
        name: input.name.trim(),
        tone_style: input.toneStyle,
        settings: JSON.stringify(settings),
        // Don't set: id, data_creator, data_updater, create_time, update_time
      };

      const result = await orm.insertTemplate([templateData as TemplateModel]);

      if (!result || result.length === 0) {
        throw new Error('Failed to create template');
      }

      return result[0];
    },
    onSuccess: () => {
      // Invalidate templates query to refetch
      queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
  });
}

// ============================================================================
// Hook 3: useUpdateTemplate - Update an existing template
// ============================================================================

export function useUpdateTemplate(): UseMutationResult<
  TemplateModel,
  Error,
  UpdateTemplateInput
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateTemplateInput): Promise<TemplateModel> => {
      if (!input.id) {
        throw new Error('Template ID is required');
      }

      if (!input.name?.trim()) {
        throw new Error('Template name is required');
      }

      if (!input.toneStyle?.trim()) {
        throw new Error('Tone/style is required');
      }

      const orm = getORM();

      // Fetch existing template
      const existing = await orm.getTemplateById(input.id);
      if (!existing || existing.length === 0) {
        throw new Error('Template not found');
      }

      const settings: TemplateSettings = {
        customInstructions: input.customInstructions,
      };

      // Update with new data, keeping original metadata
      const updatedTemplate: TemplateModel = {
        ...existing[0],
        name: input.name.trim(),
        tone_style: input.toneStyle,
        settings: JSON.stringify(settings),
        // Keep: id, data_creator, create_time (don't set data_updater, update_time)
      };

      const result = await orm.setTemplateById(input.id, updatedTemplate);

      if (!result || result.length === 0) {
        throw new Error('Failed to update template');
      }

      return result[0];
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
  });
}

// ============================================================================
// Hook 4: useDeleteTemplate - Delete a template
// ============================================================================

export function useDeleteTemplate(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (templateId: string): Promise<void> => {
      if (!templateId) {
        throw new Error('Template ID is required');
      }

      const orm = getORM();
      await orm.deleteTemplateById(templateId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
  });
}
