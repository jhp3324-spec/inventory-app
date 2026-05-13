import * as FileSystem from 'expo-file-system';

const OCR_API_KEY = 'helloworld'; // Free test key (500 req/day). Get free key at ocr.space
const OCR_URL = 'https://api.ocr.space/parse/image';

export async function performOCR(imageUri) {
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const formData = new FormData();
  formData.append('base64Image', `data:image/jpeg;base64,${base64}`);
  formData.append('language', 'kor+eng'); // Korean + English
  formData.append('isOverlayRequired', 'false');
  formData.append('detectOrientation', 'true');
  formData.append('scale', 'true');
  formData.append('OCREngine', '2');

  const response = await fetch(OCR_URL, {
    method: 'POST',
    headers: { apikey: OCR_API_KEY },
    body: formData,
  });

  const data = await response.json();

  if (data.IsErroredOnProcessing) {
    throw new Error(data.ErrorMessage?.[0] || 'OCR 처리 중 오류가 발생했습니다.');
  }

  const text = data.ParsedResults?.[0]?.ParsedText || '';
  return text.trim();
}

export function parseInventoryFromText(rawText) {
  const lines = rawText.split('\n').filter(line => line.trim().length > 0);

  // Try to extract structured data from OCR text
  const parsed = {
    item_name: '',
    quantity: '',
    unit: '',
    notes: rawText,
  };

  // Simple heuristic: first non-empty line as item name
  if (lines.length > 0) {
    parsed.item_name = lines[0].trim();
  }

  // Look for quantity patterns (numbers followed by units)
  const quantityPattern = /(\d+[\.,]?\d*)\s*(개|박스|box|kg|g|L|l|ml|ML|pcs|ea|장|봉|통|세트|set)?/i;
  for (const line of lines) {
    const match = line.match(quantityPattern);
    if (match) {
      parsed.quantity = match[1];
      if (match[2]) parsed.unit = match[2];
      break;
    }
  }

  return parsed;
}
