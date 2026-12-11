import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';
import { ImagePlus } from 'lucide-react-native';

import {
  ErrorState,
  FilePickerCard,
  NavigationHeader,
  PrimaryButton,
  ScreenContainer,
  ScrollContainer,
  SecondaryButton,
  SectionContainer,
  UploadProgress,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import { pickDocumentsForTool, pickImagesForTool } from '@/features/conversion/file-picker';
import { SelectedFilesSection } from '@/features/conversion/SelectedFilesSection';
import { ToolOptionsPanel } from '@/features/conversion/ToolOptionsPanel';
import type {
  ActiveUploadProgress,
  FilePreUploadState,
} from '@/features/conversion/useConversionSubmission';
import type { ToolMetadata } from '@/features/tools/registry';
import {
  getDefaultToolOptions,
  getToolPrimaryCtaLabel,
  getToolSchema,
  toBackendJobOptions,
  type ToolFormValues,
} from '@/features/tools/schemas';
import { useHaptics } from '@/hooks/use-haptics';
import { useResponsiveLayout } from '@/hooks/use-responsive';
import {
  DEFAULT_MAX_FILE_SIZE_BYTES,
  validateSelectedFiles,
  type PickedLocalFile,
} from '@/utils/file-validation';
import { formatFileSize } from '@/utils/formatters';

export interface ConversionWorkflowScreenProps {
  tool: ToolMetadata;
  onBack: () => void;
  maxFileSizeBytes?: number;
  uploadProgress?: ActiveUploadProgress | null;
  preUploadStates?: Record<string, FilePreUploadState>;
  submitError?: string | null;
  isUploading?: boolean;
  onCancelUpload?: () => void;
  onClearSubmitError?: () => void;
  onFilesPicked?: (files: PickedLocalFile[], replaceAll: boolean) => void;
  onFileRemoved?: (fileId: string) => void;
  onRetryFileUpload?: (file: PickedLocalFile) => void;
  onSubmitConversion?: (
    files: PickedLocalFile[],
    backendOptions: Record<string, unknown>,
  ) => void | Promise<void>;
}

/**
 * Reusable Tool Detail workflow supporting instant auto-upload on selection, validation, and options.
 */
export function ConversionWorkflowScreen({
  tool,
  onBack,
  maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
  uploadProgress = null,
  preUploadStates,
  submitError = null,
  isUploading = false,
  onCancelUpload,
  onClearSubmitError,
  onFilesPicked,
  onFileRemoved,
  onRetryFileUpload,
  onSubmitConversion,
}: ConversionWorkflowScreenProps) {
  const { theme } = useDesignTheme();
  const { triggerLightImpact, triggerSelection } = useHaptics();
  const { horizontalPadding } = useResponsiveLayout();

  const [selectedFiles, setSelectedFiles] = useState<PickedLocalFile[]>([]);
  const [pickerErrors, setPickerErrors] = useState<string[]>([]);

  const schema = useMemo(() => getToolSchema(tool.id), [tool.id]);
  const defaultValues = useMemo(() => getDefaultToolOptions(tool.id), [tool.id]);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Partial<ToolFormValues>>({
    defaultValues,
    resolver: zodResolver(schema) as Resolver<Partial<ToolFormValues>>,
    mode: 'onChange',
  });

  const isMulti = tool.maxFiles > 1;
  const hasMinimumFiles = selectedFiles.length >= tool.minFiles;

  const mergePickedResults = (picked: PickedLocalFile[], replaceAll: boolean) => {
    const existingForValidation = replaceAll ? [] : selectedFiles;
    const { validFiles, errors: validationErrors } = validateSelectedFiles(
      picked,
      existingForValidation,
      tool,
      maxFileSizeBytes,
    );

    setPickerErrors(validationErrors);
    onClearSubmitError?.();

    if (validFiles.length > 0) {
      triggerSelection();
      const nextFiles = replaceAll ? [validFiles[0]] : [...existingForValidation, ...validFiles];
      setSelectedFiles(nextFiles);
      onFilesPicked?.(replaceAll ? [validFiles[0]] : validFiles, replaceAll);
    }
  };

  const handlePickDocuments = async () => {
    setPickerErrors([]);
    const outcome = await pickDocumentsForTool(tool, isMulti);
    if (outcome.canceled) return;
    if (outcome.errorMessage) {
      setPickerErrors([outcome.errorMessage]);
      return;
    }
    mergePickedResults(outcome.files, !isMulti);
  };

  const handlePickImages = async () => {
    setPickerErrors([]);
    const remainingSlots = tool.maxFiles - selectedFiles.length;
    const outcome = await pickImagesForTool(isMulti ? remainingSlots : 1);
    if (outcome.canceled) return;
    if (outcome.errorMessage) {
      setPickerErrors([outcome.errorMessage]);
      return;
    }
    mergePickedResults(outcome.files, !isMulti);
  };

  const handleRemoveFile = (id: string) => {
    triggerSelection();
    onClearSubmitError?.();
    setSelectedFiles((prev) => prev.filter((item) => item.id !== id));
    onFileRemoved?.(id);
  };

  const handleMoveFile = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= selectedFiles.length) return;
    triggerSelection();
    setSelectedFiles((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
  };

  const handleFormSubmit = handleSubmit(async (formValues) => {
    if (!hasMinimumFiles) {
      setPickerErrors([
        `Select at least ${tool.minFiles} ${tool.minFiles === 1 ? 'file' : 'files'} before starting.`,
      ]);
      return;
    }

    triggerLightImpact();
    const backendOptions = toBackendJobOptions(tool.id, formValues as Record<string, unknown>);

    if (onSubmitConversion) {
      await onSubmitConversion(selectedFiles, backendOptions);
    }
  });

  const isAnyPreUploading = selectedFiles.some(
    (item) => preUploadStates?.[item.id]?.status === 'uploading',
  );
  const hasPreUploadError = selectedFiles.some(
    (item) => preUploadStates?.[item.id]?.status === 'error',
  );
  const hasPreUploadStates = Boolean(preUploadStates && Object.keys(preUploadStates).length > 0);
  const acceptedLabel = tool.acceptedExtensions.map((e) => e.toUpperCase()).join(', ');
  const maxLabel = formatFileSize(maxFileSizeBytes);

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']} keyboardAvoiding>
      <NavigationHeader
        title={tool.name}
        subtitle={tool.formatPair}
        onBack={onBack}
        showBorder
      />

      <ScrollContainer padded={false} bottomInset={36}>
        <View style={{ paddingHorizontal: horizontalPadding, paddingTop: theme.spacing.lg }}>
          {selectedFiles.length === 0 ? (
            <SectionContainer>
              <FilePickerCard
                testID="tool-file-dropzone"
                title={
                  tool.id === 'image-to-pdf'
                    ? 'Select Images'
                    : isMulti
                      ? 'Select PDF Files'
                      : 'Select File'
                }
                subtitle={
                  isMulti
                    ? `Pick ${tool.minFiles}–${tool.maxFiles} files`
                    : tool.formatPair
                }
                acceptedFormatsLabel={acceptedLabel}
                maxSizeLabel={maxLabel}
                onPress={tool.id === 'image-to-pdf' ? handlePickImages : handlePickDocuments}
              />

              {tool.id === 'image-to-pdf' ? (
                <SecondaryButton
                  label="Browse Files"
                  compact
                  leftIcon={
                    <ImagePlus size={16} strokeWidth={1.7} color={theme.colors.textPrimary} />
                  }
                  onPress={handlePickDocuments}
                />
              ) : null}
            </SectionContainer>
          ) : null}

          {pickerErrors.length > 0 ? (
            <SectionContainer>
              <ErrorState
                title="File validation issue"
                message={pickerErrors.join('\n')}
                retryLabel="Dismiss"
                onRetry={() => setPickerErrors([])}
              />
            </SectionContainer>
          ) : null}

          <SelectedFilesSection
            tool={tool}
            files={selectedFiles}
            preUploadStates={preUploadStates}
            onPickDocuments={handlePickDocuments}
            onPickImages={tool.id === 'image-to-pdf' ? handlePickImages : undefined}
            onRemoveFile={handleRemoveFile}
            onMoveFile={handleMoveFile}
            onRetryFileUpload={onRetryFileUpload}
          />

          <ToolOptionsPanel tool={tool} control={control} errors={errors} />

          {uploadProgress && !hasPreUploadStates ? (
            <SectionContainer>
              <UploadProgress
                bytesSent={uploadProgress.bytesSent}
                bytesTotal={uploadProgress.totalBytes}
                filename={
                  uploadProgress.totalFiles > 1
                    ? `${uploadProgress.filename} (${uploadProgress.fileIndex + 1}/${uploadProgress.totalFiles})`
                    : uploadProgress.filename
                }
              />
              {onCancelUpload ? (
                <SecondaryButton label="Cancel Upload" compact onPress={onCancelUpload} />
              ) : null}
            </SectionContainer>
          ) : null}

          {submitError ? (
            <SectionContainer>
              <ErrorState
                title="Submission failed"
                message={submitError}
                retryLabel="Dismiss"
                onRetry={onClearSubmitError}
              />
            </SectionContainer>
          ) : null}

          <SectionContainer>
            <PrimaryButton
              testID="tool-primary-submit"
              label={getToolPrimaryCtaLabel(tool.id)}
              disabled={!hasMinimumFiles || isUploading || isAnyPreUploading || hasPreUploadError}
              loading={isSubmitting || isUploading || isAnyPreUploading}
              loadingLabel={isAnyPreUploading ? 'Uploading file...' : 'Starting conversion...'}
              onPress={handleFormSubmit}
            />
          </SectionContainer>
        </View>
      </ScrollContainer>
    </ScreenContainer>
  );
}
