
"use client";

/**
 * Parses a CSV string into an array of objects.
 * Assumes the first row is headers.
 * Handles basic CSV complexities like quoted fields containing commas or newlines.
 * Converts known numeric fields (ending with '_usd' or being 'amount', 'initialBalance', 'currentBalance', 'fee') to numbers.
 */
export async function parseCSVToObjects(csvString: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    try {
      const rows = csvString.trim().split(/\r?\n/);
      if (rows.length < 2) {
        resolve([]); // Not enough rows for headers and data
        return;
      }

      const headerRow = rows[0];
      // Basic CSV header parsing (doesn't handle quotes in headers themselves)
      const headers = headerRow.split(',').map(h => h.trim());
      
      const dataRows = rows.slice(1);
      const objects: any[] = [];

      dataRows.forEach(rowStr => {
        if (!rowStr.trim()) return; // Skip empty lines

        const values: string[] = [];
        let inQuotes = false;
        let currentValue = '';

        for (let i = 0; i < rowStr.length; i++) {
          const char = rowStr[i];
          if (char === '"') {
            if (inQuotes && i + 1 < rowStr.length && rowStr[i+1] === '"') {
              // Escaped double quote
              currentValue += '"';
              i++; // Skip next quote
            } else {
              inQuotes = !inQuotes;
            }
          } else if (char === ',' && !inQuotes) {
            values.push(currentValue.trim());
            currentValue = '';
          } else {
            currentValue += char;
          }
        }
        values.push(currentValue.trim()); // Add last value

        if (values.length === headers.length) {
          const obj: any = {};
          headers.forEach((header, index) => {
            let value: any = values[index];
            // Attempt to convert known numeric fields
            if (header.endsWith('_usd') || ['amount', 'initialbalance', 'currentbalance', 'fee'].includes(header.toLowerCase())) {
              const num = parseFloat(value);
              if (!isNaN(num)) {
                value = num;
              }
            }
            // Add more type conversions here if needed (e.g., for booleans)
            obj[header] = value;
          });
          objects.push(obj);
        } else {
            console.warn(`Skipping row due to column mismatch. Expected ${headers.length}, got ${values.length}: "${rowStr}"`);
        }
      });
      resolve(objects);
    } catch (error) {
      console.error("Error parsing CSV:", error);
      reject(error);
    }
  });
}
