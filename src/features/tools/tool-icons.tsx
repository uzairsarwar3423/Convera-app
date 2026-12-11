import React from 'react';
import {
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Images,
  Layers,
  Lock,
  Minimize2,
  Presentation,
  Scissors,
  Table,
} from 'lucide-react-native';

import type { ToolCategory } from './registry';

export function renderToolIcon(toolId: string, color: string, size = 20): React.ReactNode {
  const strokeWidth = 1.65;

  switch (toolId) {
    case 'pdf-to-word':
    case 'word-to-pdf':
      return <FileText size={size} strokeWidth={strokeWidth} color={color} />;
    case 'pdf-to-ppt':
    case 'ppt-to-pdf':
    case 'word-to-ppt':
    case 'ppt-to-word':
      return <Presentation size={size} strokeWidth={strokeWidth} color={color} />;
    case 'image-to-pdf':
      return <Images size={size} strokeWidth={strokeWidth} color={color} />;
    case 'pdf-to-image':
      return <FileImage size={size} strokeWidth={strokeWidth} color={color} />;
    case 'excel-to-pdf':
      return <FileSpreadsheet size={size} strokeWidth={strokeWidth} color={color} />;
    case 'pdf-to-excel':
      return <Table size={size} strokeWidth={strokeWidth} color={color} />;
    case 'split-pdf':
      return <Scissors size={size} strokeWidth={strokeWidth} color={color} />;
    case 'merge-pdf':
      return <Layers size={size} strokeWidth={strokeWidth} color={color} />;
    case 'compress-pdf':
      return <Minimize2 size={size} strokeWidth={strokeWidth} color={color} />;
    case 'protect-pdf':
      return <Lock size={size} strokeWidth={strokeWidth} color={color} />;
    default:
      return <FileText size={size} strokeWidth={strokeWidth} color={color} />;
  }
}

export function renderCategoryIcon(
  category: ToolCategory,
  color: string,
  size = 20,
): React.ReactNode {
  const strokeWidth = 1.65;
  switch (category) {
    case 'document':
      return <FileText size={size} strokeWidth={strokeWidth} color={color} />;
    case 'image':
      return <Images size={size} strokeWidth={strokeWidth} color={color} />;
    case 'spreadsheet':
      return <FileSpreadsheet size={size} strokeWidth={strokeWidth} color={color} />;
    case 'pdf_management':
      return <FolderKanban size={size} strokeWidth={strokeWidth} color={color} />;
  }
}
