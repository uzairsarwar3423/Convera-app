import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';

import { DesignText, ErrorState, PrimaryButton, SecondaryButton } from '@/components';
import { buildApiUrl } from '@/constants/env';
import { useDesignTheme } from '@/design-system';
import { ConveraApi } from '@/services/api/convera-api';
import type { JobPreviewDto, PreviewPageDto } from '@/types/api';
import { ApiClientError, mapErrorToUserMessage } from '@/utils/error-mapper';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ZOOM_STEPS = [1, 1.5, 2] as const;
const PREVIEW_BATCH_SIZE = 10;

interface PreviewPageFrameProps {
  uri: string;
  pageNumber: number;
  width: number;
  height: number;
  radius: number;
  borderColor: string;
  showPageBadge: boolean;
  isDark: boolean;
  secondaryInk: string;
}

function PreviewPageFrame({
  uri,
  pageNumber,
  width,
  height,
  radius,
  borderColor,
  showPageBadge,
  isDark,
  secondaryInk,
}: PreviewPageFrameProps) {
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setLoadState('loading');
  }, [uri]);

  const cardSurface = isDark ? '#18181C' : '#FAFAFA';

  return (
    <View
      style={[
        styles.pageCard,
        {
          width,
          height,
          borderRadius: radius,
          borderColor,
          backgroundColor: loadState === 'loaded' ? '#FFFFFF' : cardSurface,
        },
      ]}>
      <Image
        key={`${uri}#${attempt}`}
        source={{ uri }}
        style={styles.pageImage}
        contentFit="contain"
        transition={120}
        cachePolicy="memory-disk"
        onLoad={() => setLoadState('loaded')}
        onLoadEnd={() => setLoadState((prev) => (prev === 'error' ? 'error' : 'loaded'))}
        onError={() => setLoadState('error')}
      />
      {loadState === 'loading' ? (
        <View style={styles.pageOverlayState}>
          <ActivityIndicator size="small" color={secondaryInk} />
        </View>
      ) : null}
      {loadState === 'error' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Retry loading page ${pageNumber}`}
          onPress={() => {
            setLoadState('loading');
            setAttempt((a) => a + 1);
          }}
          style={styles.pageOverlayState}>
          <DesignText variant="caption" style={{ color: secondaryInk }}>
            Unable to load page {pageNumber}. Tap to retry.
          </DesignText>
        </Pressable>
      ) : null}
      {showPageBadge ? (
        <View style={styles.pageNumberBadge}>
          <DesignText variant="caption" style={styles.pageNumberText}>
            {pageNumber}
          </DesignText>
        </View>
      ) : null}
    </View>
  );
}

export interface InAppFilePreviewModalProps {
  visible: boolean;
  jobId: string | null | undefined;
  filename: string;
  extension?: string;
  localFileUri?: string;
  isDownloading?: boolean;
  onClose: () => void;
  onDownload?: () => void;
  onShare?: () => void;
}

/**
 * Full-screen responsive in-app document & image viewer supporting PDF, Word, PPT, Excel, ZIP, and images.
 */
export function InAppFilePreviewModal({
  visible,
  jobId,
  filename,
  extension = '.pdf',
  localFileUri,
  isDownloading = false,
  onClose,
  onDownload,
  onShare,
}: InAppFilePreviewModalProps) {
  const { theme } = useDesignTheme();
  const queryClient = useQueryClient();
  const isDark = theme.colors.scheme === 'dark';
  const insets = useContext(SafeAreaInsetsContext) ?? { top: 0, right: 0, bottom: 0, left: 0 };
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();

  const normalizedExt = useMemo(() => {
    const raw = (extension || '').trim().toLowerCase();
    return raw.startsWith('.') ? raw : `.${raw}`;
  }, [extension]);

  const [previewData, setPreviewData] = useState<JobPreviewDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [unlockedPassword, setUnlockedPassword] = useState<string | undefined>(undefined);
  const [zoomIdx, setZoomIdx] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState(1);

  const listRef = useRef<FlatList<PreviewPageDto>>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fetchedForJobRef = useRef<string | null>(null);
  const loadingRangeRef = useRef<string | null>(null);

  const zoomFactor = ZOOM_STEPS[zoomIdx] ?? 1;
  const basePageWidth = Math.max(260, Math.min(viewportWidth - 28, 860));
  const scaledPageWidth = Math.round(basePageWidth * zoomFactor);

  const loadPreview = useCallback(
    async (
      unlockPassword?: string,
      fromPage = 1,
      toPage = PREVIEW_BATCH_SIZE,
      append = false,
    ) => {
      if (!jobId) return;

      // Instant local preview when the saved output itself is a standalone image
      if (localFileUri && IMAGE_EXTS.has(normalizedExt)) {
        fetchedForJobRef.current = jobId;
        setPreviewData({
          jobId,
          outputFilename: filename,
          extension: normalizedExt,
          mimeType: `image/${normalizedExt.replace('.', '')}`,
          sizeBytes: 0,
          kind: 'image',
          pageCount: 1,
          totalPages: 1,
          hasMore: false,
          truncated: false,
          pages: [{ pageNumber: 1, url: localFileUri, width: null, height: null }],
          expiresAt: new Date(Date.now() + 600_000).toISOString(),
        });
        setPasswordRequired(false);
        setErrorMessage(null);
        return;
      }

      if (!unlockPassword && !append && fromPage === 1) {
        const cached = queryClient.getQueryData<JobPreviewDto>(['job-preview', jobId]);
        if (cached && cached.pages.length > 0) {
          fetchedForJobRef.current = jobId;
          setPreviewData(cached);
          setPasswordRequired(false);
          setErrorMessage(null);
          return;
        }
      }

      const rangeKey = `${jobId}:${fromPage}:${toPage}`;
      if (append && loadingRangeRef.current === rangeKey) {
        return;
      }
      loadingRangeRef.current = rangeKey;

      if (!append) {
        abortRef.current?.abort();
      }
      const ctrl = new AbortController();
      if (!append) {
        abortRef.current = ctrl;
      }

      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);
      if (unlockPassword) {
        setPasswordError(null);
      }

      try {
        const result = await ConveraApi.getJobPreview(
          jobId,
          { password: unlockPassword, fromPage, toPage },
          ctrl.signal,
        );
        if (ctrl.signal.aborted) return;
        fetchedForJobRef.current = jobId;
        if (!unlockPassword) {
          queryClient.setQueryData(['job-preview', jobId], result);
        } else {
          setUnlockedPassword(unlockPassword);
        }
        setPreviewData(result);
        setPasswordRequired(false);
        setPasswordInput('');
        setPasswordError(null);
        if (!append) setCurrentPage(1);
      } catch (err) {
        if (ctrl.signal.aborted) return;
        if (!append) fetchedForJobRef.current = null;
        if (err instanceof ApiClientError && err.code === 'PASSWORD_REQUIRED') {
          setPasswordRequired(true);
          setErrorMessage(null);
        } else if (err instanceof ApiClientError && err.code === 'INVALID_PASSWORD') {
          setPasswordRequired(true);
          setPasswordError('Incorrect password. Please check and try again.');
        } else if (!append) {
          setErrorMessage(mapErrorToUserMessage(err));
        }
      } finally {
        if (loadingRangeRef.current === rangeKey) {
          loadingRangeRef.current = null;
        }
        if (!ctrl.signal.aborted) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [filename, jobId, localFileUri, normalizedExt, queryClient],
  );

  const handleLoadMore = useCallback(() => {
    if (!previewData?.hasMore || isLoadingMore || isLoading) return;
    const lastPage =
      previewData.pages.length > 0
        ? previewData.pages[previewData.pages.length - 1].pageNumber
        : 0;
    const nextFrom = lastPage + 1;
    const nextTo = nextFrom + PREVIEW_BATCH_SIZE - 1;
    void loadPreview(unlockedPassword, nextFrom, nextTo, true);
  }, [
    isLoading,
    isLoadingMore,
    loadPreview,
    previewData?.hasMore,
    previewData?.pages,
    unlockedPassword,
  ]);

  useEffect(() => {
    if (!visible) {
      abortRef.current?.abort();
      setZoomIdx(0);
      setCurrentPage(1);
      setPasswordError(null);
      return;
    }

    if (!jobId) return;
    if (fetchedForJobRef.current !== jobId) {
      setPreviewData((prev) => (prev?.jobId === jobId ? prev : null));
      void loadPreview();
    }
  }, [jobId, loadPreview, visible]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleToggleZoom = () => {
    setZoomIdx((idx) => (idx + 1) % ZOOM_STEPS.length);
  };

  const handleStepPage = (delta: number) => {
    if (!previewData || previewData.pages.length <= 1) return;
    const nextIdx = Math.max(0, Math.min(previewData.pages.length - 1, currentPage - 1 + delta));
    setCurrentPage(nextIdx + 1);
    listRef.current?.scrollToIndex({ index: nextIdx, animated: true });
  };

  const handleScroll = useCallback(
    (evt: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!previewData || previewData.pages.length <= 1) return;
      const offsetY = evt.nativeEvent.contentOffset.y;
      const avgHeight =
        evt.nativeEvent.contentSize.height / Math.max(1, previewData.pages.length);
      if (avgHeight > 0) {
        const estimated = Math.max(
          1,
          Math.min(previewData.pages.length, Math.round(offsetY / avgHeight) + 1),
        );
        setCurrentPage(estimated);
      }
    },
    [previewData],
  );

  const stageBg = isDark ? '#0B0B0D' : '#F3F4F6';
  const chromeBg = isDark ? '#141417' : '#FFFFFF';
  const pillBg = isDark ? '#202025' : '#F4F4F5';
  const borderCol = isDark ? '#27272E' : '#E4E4E7';
  const primaryInk = isDark ? '#FAFAFA' : '#09090B';
  const secondaryInk = isDark ? '#A1A1AA' : '#52525B';

  const extLabel = normalizedExt.replace('.', '').toUpperCase() || 'FILE';
  const totalShown = previewData?.pages.length ?? 0;

  const renderPage = useCallback(
    ({ item }: { item: PreviewPageDto }) => {
      const aspect =
        item.width && item.height && item.height > 0 ? item.width / item.height : 8.5 / 11;
      const pageHeight = Math.round(scaledPageWidth / Math.max(0.35, Math.min(2.6, aspect)));
      const resolvedUri = item.path
        ? buildApiUrl(item.path)
        : item.url.startsWith('/')
          ? buildApiUrl(item.url)
          : item.url;

      return (
        <PreviewPageFrame
          uri={resolvedUri}
          pageNumber={item.pageNumber}
          width={scaledPageWidth}
          height={pageHeight}
          radius={theme.radius.md}
          borderColor={borderCol}
          showPageBadge={totalShown > 1}
          isDark={isDark}
          secondaryInk={secondaryInk}
        />
      );
    },
    [borderCol, isDark, scaledPageWidth, secondaryInk, theme.radius.md, totalShown],
  );

  const previewListFooter =
    previewData && isLoadingMore ? (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={primaryInk} />
        <DesignText variant="caption" style={{ color: secondaryInk, marginTop: 6 }}>
          Loading next slides ({previewData.pageCount} of {previewData.totalPages})...
        </DesignText>
      </View>
    ) : previewData?.hasMore ? (
      <SecondaryButton
        label={`Load Next Pages (${previewData.pageCount} of ${previewData.totalPages})`}
        compact
        onPress={handleLoadMore}
      />
    ) : previewData?.truncated ? (
      <View
        style={[
          styles.truncatedNotice,
          {
            backgroundColor: chromeBg,
            borderColor: borderCol,
            borderRadius: theme.radius.md,
          },
        ]}>
        <DesignText variant="caption" style={{ color: secondaryInk }}>
          Showing first {previewData.pageCount} of {previewData.totalPages} pages.
        </DesignText>
        {onDownload ? (
          <SecondaryButton
            label="Download Full File"
            compact
            onPress={onDownload}
          />
        ) : null}
      </View>
    ) : undefined;

  const sharedFlatListProps = {
    data: previewData?.pages ?? [],
    keyExtractor: (item: PreviewPageDto) => `p-${item.pageNumber}`,
    renderItem: renderPage,
    removeClippedSubviews: false,
    initialNumToRender: 4,
    maxToRenderPerBatch: 6,
    windowSize: 9,
    onScroll: handleScroll,
    scrollEventThrottle: 120,
    onEndReached: handleLoadMore,
    onEndReachedThreshold: 0.65,
    ListFooterComponent: previewListFooter,
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: stageBg }]}>
        {/* Top Minimalist Toolbar */}
        <View
          style={[
            styles.topBar,
            {
              backgroundColor: chromeBg,
              borderBottomColor: borderCol,
              paddingTop: Math.max(insets.top + 8, 14),
              paddingBottom: 12,
              paddingHorizontal: 14,
            },
          ]}>
          <Pressable
            testID="preview-close-button"
            accessibilityRole="button"
            accessibilityLabel="Close preview"
            hitSlop={8}
            onPress={onClose}
            style={({ pressed }) => [
              styles.roundIconBtn,
              {
                borderRadius: theme.radius.full,
                backgroundColor: pressed ? borderCol : pillBg,
              },
            ]}>
            <X size={19} strokeWidth={2} color={primaryInk} />
          </Pressable>

          <View style={styles.titleBlock}>
            <DesignText variant="headingMd" style={{ color: primaryInk }} numberOfLines={1}>
              {filename}
            </DesignText>
            <DesignText variant="caption" style={{ color: secondaryInk }} numberOfLines={1}>
              {totalShown > 0
                ? `${extLabel} · Page ${currentPage} of ${previewData?.totalPages ?? totalShown}`
                : extLabel}
            </DesignText>
          </View>

          <View style={styles.rightActions}>
            {totalShown > 0 ? (
              <Pressable
                testID="preview-zoom-button"
                accessibilityRole="button"
                accessibilityLabel={`Zoom ${zoomFactor}x`}
                hitSlop={6}
                onPress={handleToggleZoom}
                style={({ pressed }) => [
                  styles.roundIconBtn,
                  {
                    borderRadius: theme.radius.full,
                    backgroundColor: pressed ? borderCol : pillBg,
                  },
                ]}>
                {zoomIdx === ZOOM_STEPS.length - 1 ? (
                  <ZoomOut size={18} strokeWidth={1.85} color={primaryInk} />
                ) : (
                  <ZoomIn size={18} strokeWidth={1.85} color={primaryInk} />
                )}
              </Pressable>
            ) : null}

            {onDownload ? (
              <Pressable
                testID="preview-download-button"
                accessibilityRole="button"
                accessibilityLabel="Download file"
                disabled={isDownloading}
                hitSlop={6}
                onPress={onDownload}
                style={({ pressed }) => [
                  styles.roundIconBtn,
                  {
                    borderRadius: theme.radius.full,
                    backgroundColor: pressed ? borderCol : pillBg,
                    opacity: isDownloading ? 0.5 : 1,
                  },
                ]}>
                <Download size={18} strokeWidth={1.85} color={primaryInk} />
              </Pressable>
            ) : null}

            {onShare ? (
              <Pressable
                testID="preview-share-button"
                accessibilityRole="button"
                accessibilityLabel="Share file"
                hitSlop={6}
                onPress={onShare}
                style={({ pressed }) => [
                  styles.roundIconBtn,
                  {
                    borderRadius: theme.radius.full,
                    backgroundColor: pressed ? borderCol : pillBg,
                  },
                ]}>
                <Share2 size={18} strokeWidth={1.85} color={primaryInk} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Responsive Preview Stage */}
        <View style={styles.stageContainer}>
          {isLoading ? (
            <View style={styles.centerState}>
              <View
                style={[
                  styles.loadingCard,
                  {
                    backgroundColor: chromeBg,
                    borderColor: borderCol,
                    borderRadius: theme.radius.xl,
                    width: Math.min(340, viewportWidth - 40),
                    height: Math.min(320, Math.round(viewportHeight * 0.42)),
                  },
                ]}>
                <ActivityIndicator size="large" color={primaryInk} />
                <DesignText
                  variant="headingMd"
                  style={{ color: primaryInk, marginTop: 16 }}>
                  Preparing Preview
                </DesignText>
                <DesignText
                  variant="bodySm"
                  style={{ color: secondaryInk, marginTop: 4, textAlign: 'center' }}>
                  Rendering {extLabel} pages cleanly inside Convera...
                </DesignText>
              </View>
            </View>
          ) : passwordRequired ? (
            <View style={styles.centerState}>
              <View
                style={[
                  styles.passwordCard,
                  {
                    backgroundColor: chromeBg,
                    borderColor: borderCol,
                    borderRadius: theme.radius.xl,
                    width: Math.min(380, viewportWidth - 36),
                  },
                ]}>
                <View
                  style={[
                    styles.lockCircle,
                    { backgroundColor: pillBg, borderRadius: theme.radius.full },
                  ]}>
                  <Lock size={22} strokeWidth={1.85} color={primaryInk} />
                </View>
                <DesignText variant="headingMd" style={{ color: primaryInk }}>
                  Protected PDF
                </DesignText>
                <DesignText
                  variant="bodySm"
                  style={{ color: secondaryInk, textAlign: 'center' }}>
                  Enter the document password to unlock this preview inside the app.
                </DesignText>
                <TextInput
                  testID="preview-password-input"
                  value={passwordInput}
                  onChangeText={(txt) => {
                    setPasswordInput(txt);
                    if (passwordError) setPasswordError(null);
                  }}
                  placeholder="Enter PDF password"
                  placeholderTextColor={secondaryInk}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.passwordInput,
                    {
                      color: primaryInk,
                      backgroundColor: pillBg,
                      borderColor: passwordError ? theme.colors.error : borderCol,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                  onSubmitEditing={() => {
                    if (passwordInput.trim()) void loadPreview(passwordInput);
                  }}
                />
                {passwordError ? (
                  <DesignText variant="caption" tone="error">
                    {passwordError}
                  </DesignText>
                ) : null}
                <PrimaryButton
                  label="Unlock Preview"
                  disabled={!passwordInput.trim()}
                  onPress={() => void loadPreview(passwordInput)}
                />
              </View>
            </View>
          ) : errorMessage ? (
            <View style={styles.centerState}>
              <View style={{ width: Math.min(390, viewportWidth - 32) }}>
                <ErrorState
                  title="Preview Unavailable"
                  message={errorMessage}
                  retryLabel="Retry Preview"
                  onRetry={() => void loadPreview()}
                  secondaryLabel={onDownload ? 'Download File' : undefined}
                  onSecondaryPress={onDownload}
                />
              </View>
            </View>
          ) : previewData && previewData.pages.length > 0 ? (
            zoomFactor > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator
                contentContainerStyle={styles.zoomScrollWrap}>
                <FlatList
                  ref={listRef}
                  {...sharedFlatListProps}
                  contentContainerStyle={{
                    paddingVertical: 18,
                    paddingHorizontal: 14,
                    gap: 14,
                    paddingBottom: Math.max(insets.bottom + 72, 84),
                  }}
                />
              </ScrollView>
            ) : (
              <FlatList
                ref={listRef}
                {...sharedFlatListProps}
                contentContainerStyle={[
                  styles.verticalListContent,
                  { paddingBottom: Math.max(insets.bottom + 72, 84) },
                ]}
              />
            )
          ) : null}

          {/* Floating Bottom Pager & Zoom Pill */}
          {previewData && previewData.pages.length > 1 && !isLoading && !errorMessage ? (
            <View
              style={[
                styles.floatingPill,
                {
                  bottom: Math.max(insets.bottom + 14, 20),
                  backgroundColor: chromeBg,
                  borderColor: borderCol,
                  borderRadius: theme.radius.full,
                },
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous page"
                disabled={currentPage <= 1}
                onPress={() => handleStepPage(-1)}
                style={[styles.pagerBtn, { opacity: currentPage <= 1 ? 0.35 : 1 }]}>
                <ChevronLeft size={16} strokeWidth={2} color={primaryInk} />
              </Pressable>
              <DesignText variant="metaMono" style={{ color: primaryInk, paddingHorizontal: 8 }}>
                {currentPage} / {previewData.pages.length}
              </DesignText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next page"
                disabled={currentPage >= previewData.pages.length}
                onPress={() => handleStepPage(1)}
                style={[
                  styles.pagerBtn,
                  { opacity: currentPage >= previewData.pages.length ? 0.35 : 1 },
                ]}>
                <ChevronRight size={16} strokeWidth={2} color={primaryInk} />
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    gap: 10,
  },
  roundIconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stageContainer: {
    flex: 1,
    position: 'relative',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingCard: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  passwordCard: {
    borderWidth: 1,
    padding: 24,
    gap: 12,
    alignItems: 'center',
  },
  lockCircle: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passwordInput: {
    width: '100%',
    height: 46,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  zoomScrollWrap: {
    flexGrow: 1,
  },
  verticalListContent: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 14,
    gap: 14,
  },
  pageCard: {
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  pageImage: {
    width: '100%',
    height: '100%',
  },
  pageOverlayState: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  pageNumberBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(9, 9, 11, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pageNumberText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  truncatedNotice: {
    borderWidth: 1,
    padding: 14,
    gap: 10,
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingPill: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 6,
  },
  pagerBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
