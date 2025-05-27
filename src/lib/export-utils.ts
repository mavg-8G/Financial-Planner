
// src/lib/export-utils.ts
"use client";

/**
 * Escapes a single field for CSV format.
 * - Wraps in double quotes if it contains a comma, double quote, or newline.
 * - Doubles any existing double quotes within the field.
 */
function escapeCSVField(field: any): string {
  const stringField = String(field === null || field === undefined ? '' : field);
  if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n') || stringField.includes('\r')) {
    return `"${stringField.replace(/"/g, '""')}"`;
  }
  return stringField;
}

/**
 * Converts an array of objects to a CSV formatted string.
 * @param data Array of objects to convert.
 * @param headers Optional array of strings for header row. If not provided, keys of the first object are used.
 * @returns A string in CSV format.
 */
export function convertToCSV(data: any[], headers?: string[]): string {
  if (!data || data.length === 0) {
    return '';
  }

  const columnHeaders = headers || Object.keys(data[0]);
  
  const headerRow = columnHeaders.map(header => escapeCSVField(header)).join(',');
  
  const rows = data.map(obj => {
    return columnHeaders.map(header => {
      // Try to access by header key, fallback for slightly different key casings if any
      const key = Object.keys(obj).find(k => k.toLowerCase() === header.toLowerCase()) || header;
      return escapeCSVField(obj[key]);
    }).join(',');
  });
  
  return [headerRow, ...rows].join('\n');
}

/**
 * Triggers a browser download for the given CSV string.
 * @param csvString The CSV data as a string.
 * @param filename The desired name for the downloaded file.
 */
export function downloadCSV(csvString: string, filename: string): void {
  if (typeof window === "undefined") return;

  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) { // feature detection
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } else {
    // Fallback for older browsers (less common now)
    alert("CSV download is not supported by your browser.");
  }
}
