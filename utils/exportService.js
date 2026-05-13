import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { utils, write } from 'xlsx';

export async function exportToExcel(items) {
  const worksheetData = [
    ['품목명', '수량', '단위', '메모', '등록일'],
    ...items.map(item => [
      item.item_name,
      item.quantity || '',
      item.unit || '',
      item.notes || '',
      item.created_at,
    ]),
  ];

  const worksheet = utils.aoa_to_sheet(worksheetData);
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, worksheet, '재고목록');

  const excelBuffer = write(workbook, { type: 'base64', bookType: 'xlsx' });
  const fileUri = FileSystem.documentDirectory + `재고목록_${Date.now()}.xlsx`;

  await FileSystem.writeAsStringAsync(fileUri, excelBuffer, {
    encoding: FileSystem.EncodingType.Base64,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: '엑셀 파일 저장',
    });
  }
}

export async function exportToPDF(items) {
  const rows = items
    .map(
      item => `
      <tr>
        <td>${item.item_name}</td>
        <td>${item.quantity || '-'}</td>
        <td>${item.unit || '-'}</td>
        <td>${item.notes || '-'}</td>
        <td>${item.created_at?.split('T')[0] || item.created_at || '-'}</td>
      </tr>`
    )
    .join('');

  const html = `
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        h1 { color: #333; font-size: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th { background: #4CAF50; color: white; padding: 8px; text-align: left; font-size: 12px; }
        td { border: 1px solid #ddd; padding: 8px; font-size: 11px; }
        tr:nth-child(even) { background: #f9f9f9; }
      </style>
    </head>
    <body>
      <h1>재고 목록</h1>
      <p>출력일: ${new Date().toLocaleDateString('ko-KR')}</p>
      <table>
        <thead>
          <tr><th>품목명</th><th>수량</th><th>단위</th><th>메모</th><th>등록일</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  const destUri = FileSystem.documentDirectory + `재고목록_${Date.now()}.pdf`;
  await FileSystem.moveAsync({ from: uri, to: destUri });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(destUri, {
      mimeType: 'application/pdf',
      dialogTitle: 'PDF 저장',
    });
  }
}
