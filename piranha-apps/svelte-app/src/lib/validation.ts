import Papa from "papaparse";
import { m } from "../paraglide/messages";

type ValidationResult = {
  success: boolean;
  message?: string;
};

type SampleFileValidationResult = ValidationResult & {
  sampleNames?: string[];
}

type SampleRow = {
  sample: string;
  barcode: string;
};

const invalidChars = new Set(["|", ";", ":", '"', "'", "*", "<", ">", "?"]);
const barcodeRegex = /^barcode\d{2}$/;
const requiredColumns = ["sample", "barcode"];

const validateCharsInColumns = (
  row,
  columnsToCheck,
): SampleFileValidationResult | null => {
  for (const col of columnsToCheck) {
    const value = row[col];
    if (value) {
      // Check for whitespace separately from other invalid chars to allow for less confusing error message
      if (value.includes(" ")) {
        return { success: false, message: m.formsErrorSpacesInFile({ col }) };
      }

      for (const char of value) {
        if (invalidChars.has(char)) {
          return {
            success: false,
            message: m.formsErrorInvalidCharInFile({ col, char }),
          };
        }
      }
    }
  }
  return null;
};

export const validateSamplesFile = (
  samplesFileText: string,
  allMetadataToHeader: boolean,
): SampleFileValidationResult => {
  const result = Papa.parse<SampleRow>(samplesFileText, {
    header: true,
    skipEmptyLines: true,
  });

  // Check for the expected columns
  const fields = result.meta.fields ?? [];
  const missingColumns = requiredColumns.filter(
    (column) => !fields.includes(column),
  );

  if (missingColumns.length > 0) {
    return {
      success: false,
      message: m.formsErrorMissingColumns({
        columns: missingColumns.join(", "),
      }),
    };
  }

  // If parse errors, just report the first one
  if (result.errors.length > 0) {
    const firstError = result.errors[0];
    const rowIdx = (firstError.row ?? 0) + 1;
    return {
      success: false,
      message: `${m.formsErrorInvalidRow({ index: rowIdx })} ${firstError.message}`,
    };
  }

  if (result.data.length === 0) {
    return { success: false, message: m.formsErrorZeroRows() };
  }

  // Invalid chars - check only the sample column if not allMetadataToHeader.
  // We're already doing regex on barcodes so no further check should be required.
  const columnsToCheck = allMetadataToHeader
    ? result.meta.fields.filter((c) => c !== "barcode")
    : ["sample"];
  const barcodes = [];
  const samples = [];
  for (const row of result.data) {
    const barcode = row.barcode;
    if (!barcode) {
      return {
        success: false,
        message: m.formsErrorSamplesFileMissingBarcode(),
      };
    }

    // Check for duplicate barcodes
    if (barcodes.includes(barcode)) {
      return {
        success: false,
        message: m.formsErrorSamplesFileDuplicateBarcode({
          barcode: barcode,
        }),
      };
    } else {
      barcodes.push(barcode);
    }

    const sample = row.sample;
    if (sample) {
      samples.push(sample);
    }

    if (!barcodeRegex.test(barcode)) {
      return {
        success: false,
        message: m.formsErrorSamplesFileInvalidBarcode({
          barcode: row.barcode,
        }),
      };
    }

    // Check for invalid chars
    const validateCharsResult = validateCharsInColumns(row, columnsToCheck);
    if (validateCharsResult) {
      return validateCharsResult;
    }
  }

  if (samples.length === 0) {
    return { success: false, message: m.formsErrorSamplesFileNoSamples() };
  }

  return { success: true, sampleNames: samples };
};

export const validateControlSample = (control: string, availableSamples: string[]): ValidationResult => {
  // control may be comma separated list of multiple sample names
  // don't check empty string value
  if (control.length > 0) {
    const values = control.split(",");
    const notValid = values.filter((v) => !availableSamples.includes(v));
    if (notValid.length > 0) {
      return {success: false, message: m.formsErrorControlSampleNotAvailable({control: notValid.join(",")})};
    }
  }
  return {success: true}
}
