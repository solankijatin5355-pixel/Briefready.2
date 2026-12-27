import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import { UploadedDocMeta } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ParsedDocumentResult {
  text: string;
  meta: UploadedDocMeta;
}

export function validateDocumentFile(file: File, expectedType: 'pdf' | 'docx'): string | null {
  const lower = file.name.toLowerCase();
  if (expectedType === 'pdf') {
    if (!lower.endsWith('.pdf') && file.type !== 'application/pdf') {
      return 'Invalid file type. Please select a valid .pdf document.';
    }
  } else {
    if (
      !lower.endsWith('.docx') &&
      file.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      return 'Invalid file type. Please select a valid .docx Word document (legacy .doc is not supported).';
    }
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File is too large. Maximum allowed size is 10 MB.';
  }
  return null;
}

/**
 * Feature 11: Real client-side PDF text extraction using pdfjs-dist.
 */
export async function extractTextFromPdf(file: File): Promise<ParsedDocumentResult> {
  const validationError = validateDocumentFile(file, 'pdf');
  if (validationError) {
    throw new Error(validationError);
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i += 1) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (strings) pages.push(strings);
    }

    const fullText = pages.join('\n\n').trim();
    const warnings: string[] = [];

    if (!fullText) {
      throw new Error(
        'No selectable text found in this PDF. It appears to be a scanned/image-based PDF — OCR is required to read scanned PDFs.'
      );
    }
    if (fullText.length < 25) {
      warnings.push('Very little text was extracted. If this PDF contains scanned images, please note OCR is required.');
    }

    return {
      text: fullText,
      meta: {
        fileName: file.name,
        fileType: 'pdf',
        fileSize: file.size,
        extractedAt: new Date().toISOString(),
        extractedCharCount: fullText.length,
        pageCount: pdf.numPages,
        warnings,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('OCR')) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : 'Unable to read PDF file.';
    throw new Error(`PDF extraction failed: ${msg}`);
  }
}

/**
 * Feature 12: Real client-side DOCX text extraction using mammoth.
 */
export async function extractTextFromDocx(file: File): Promise<ParsedDocumentResult> {
  const validationError = validateDocumentFile(file, 'docx');
  if (validationError) {
    throw new Error(validationError);
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const fullText = (result.value || '').replace(/\n{3,}/g, '\n\n').trim();

    if (!fullText) {
      throw new Error('No readable text could be extracted from this DOCX document.');
    }

    const warnings = result.messages
      .filter((m) => m.type === 'warning')
      .map((m) => m.message)
      .slice(0, 3);

    return {
      text: fullText,
      meta: {
        fileName: file.name,
        fileType: 'docx',
        fileSize: file.size,
        extractedAt: new Date().toISOString(),
        extractedCharCount: fullText.length,
        warnings,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to read DOCX file.';
    throw new Error(`DOCX extraction failed: ${msg}`);
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
