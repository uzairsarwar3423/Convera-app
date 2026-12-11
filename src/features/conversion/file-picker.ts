import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import type { ToolMetadata } from '@/features/tools/registry';
import {
  extractFileExtension,
  inferExtensionFromMime,
  type PickedLocalFile,
} from '@/utils/file-validation';

export interface PickerOutcome {
  canceled: boolean;
  permissionDenied?: boolean;
  files: PickedLocalFile[];
  errorMessage?: string;
}

function createPickedId(uri: string, index: number): string {
  return `${Date.now()}-${index}-${uri.slice(-16)}`;
}

export async function pickDocumentsForTool(
  tool: ToolMetadata,
  allowMultiple: boolean,
): Promise<PickerOutcome> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: [...tool.acceptedMimeTypes],
      multiple: allowMultiple,
      copyToCacheDirectory: true,
    });

    if (result.canceled) {
      return { canceled: true, files: [] };
    }

    const files: PickedLocalFile[] = result.assets.map((asset, idx) => {
      const mime = asset.mimeType ?? '';
      const rawName = asset.name || `document_${idx + 1}`;
      const ext = extractFileExtension(rawName) || inferExtensionFromMime(mime);
      const normalizedName = extractFileExtension(rawName) ? rawName : `${rawName}${ext}`;
      return {
        id: createPickedId(asset.uri, idx),
        uri: asset.uri,
        name: normalizedName,
        extension: ext,
        mimeType: mime,
        sizeBytes: asset.size ?? asset.file?.size,
      };
    });

    return { canceled: false, files };
  } catch {
    return {
      canceled: false,
      files: [],
      errorMessage: 'Unable to open your device file browser. Please try again.',
    };
  }
}

export async function pickImagesForTool(remainingSlots: number): Promise<PickerOutcome> {
  try {
    if (Platform.OS !== 'web') {
      const existingPerm = await ImagePicker.getMediaLibraryPermissionsAsync();
      let granted = existingPerm.granted;
      if (!granted) {
        const requested = await ImagePicker.requestMediaLibraryPermissionsAsync();
        granted = requested.granted;
      }
      if (!granted) {
        return {
          canceled: false,
          permissionDenied: true,
          files: [],
          errorMessage: 'Photo library access is required to pick images. Enable Photos permission in device settings.',
        };
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: remainingSlots > 1,
      orderedSelection: true,
      selectionLimit: Math.max(1, remainingSlots),
      quality: 1,
    });

    if (result.canceled) {
      return { canceled: true, files: [] };
    }

    const files: PickedLocalFile[] = result.assets.map((asset, idx) => {
      const mime = asset.mimeType ?? 'image/jpeg';
      const fallbackExt = inferExtensionFromMime(mime) || '.jpg';
      const rawName = asset.fileName || `image_${idx + 1}${fallbackExt}`;
      const ext = extractFileExtension(rawName) || fallbackExt;
      const normalizedName = extractFileExtension(rawName) ? rawName : `${rawName}${ext}`;

      return {
        id: createPickedId(asset.uri, idx),
        uri: asset.uri,
        name: normalizedName,
        extension: ext,
        mimeType: mime,
        sizeBytes: asset.fileSize ?? asset.file?.size,
        width: asset.width > 0 ? asset.width : undefined,
        height: asset.height > 0 ? asset.height : undefined,
      };
    });

    return { canceled: false, files };
  } catch {
    return {
      canceled: false,
      files: [],
      errorMessage: 'Unable to open your photo library right now. Try browsing files instead.',
    };
  }
}
