import { describe, test, expect } from "vitest";
import { validateSamplesFile } from "$lib/validation";
import { i18n } from "$lib/i18n.svelte";

const joinRows = (rows: string[]): string => rows.join("\n");

const expectSuccess = (
  samplesFileRows: string[],
  allMetadataToHeader: boolean = false,
): void => {
  expect(
    validateSamplesFile(joinRows(samplesFileRows), allMetadataToHeader),
  ).toStrictEqual({
    success: true,
  });
};

type Language = "en" | "fr" | "pt";
const expectError = (
  samplesFileRows: string[],
  expectedErrorTranslations: Record<Language, string>,
  allMetadataToHeader: boolean = false,
): void => {
  for (const lang of Object.keys(expectedErrorTranslations)) {
    i18n.lang = lang;
    expect(
      validateSamplesFile(joinRows(samplesFileRows), allMetadataToHeader),
    ).toStrictEqual({
      success: false,
      message: expectedErrorTranslations[lang as Language],
    });
  }
};

describe("validateSamplesFile", () => {
  test("passes a valid file", () => {
    expectSuccess([
      "barcode,sample",
      "barcode01,sample01",
      "barcode02,sample02",
      "barcode03,sample03",
    ]);
  });

  test("accepts additional columns", () => {
    expectSuccess([
      "barcode,sample,extra",
      "barcode01,sample01,extra1",
      "barcode02,sample02,extra2",
      "barcode03,sample03,extra3",
    ]);
  });

  test("errors on invalid csv", () => {
    expectError(["barcode,sample", "csv,with,,", "bad,data"], {
      en: "Row 1 is invalid. Too many fields: expected 2 fields but parsed 4",
      fr: "La ligne 1 est invalide. Too many fields: expected 2 fields but parsed 4",
      pt: "A linha 1 é inválida. Too many fields: expected 2 fields but parsed 4",
    });
  });

  test("does not error with one missing sample value", () => {
    expectSuccess([
      "barcode,sample",
      "barcode01,sample01",
      "barcode02,",
      "barcode03,sample03",
    ]);
  });

  test("errors if all sample values are missing", () => {
    expectError(["barcode,sample", "barcode01,", "barcode02,", "barcode03,"], {
      en: "File contains no values in sample column",
      fr: "Le fichier ne contient aucune valeur dans la colonne sample",
      pt: "O ficheiro não contém valores na coluna sample",
    });
  });

  test("errors if missing barcode value", () => {
    expectError(
      [
        "barcode,sample",
        "barcode01,sample01",
        "barcode02,sample02",
        ",sample03",
      ],
      {
        en: "File contains missing barcodes",
        fr: "Le fichier contient des codes-barres manquants",
        pt: "O ficheiro contém códigos de barras em falta",
      },
    );
  });

  test("errors if missing column", () => {
    expectError(["barcode", "barcode01", "barcode02", "barcode03"], {
      en: "File is missing required columns: sample",
      fr: "Le fichier ne contient pas les colonnes obligatoires suivantes : sample",
      pt: "O ficheiro não tem as colunas obrigatórias: sample",
    });
  });

  test("errors if file contains whitespace in checked column", () => {
    expectError(["barcode,sample", "barcode01, sample01"], {
      en: "File contains space characters in sample column",
      fr: "Le fichier contient des espaces dans la colonne sample",
      pt: "O ficheiro contém espaços na coluna sample",
    });
  });

  test("errors if additional column contains invalid char, where allMetadataToHeader is true", () => {
    expectError(
      [
        "barcode,sample,extra",
        "barcode01,sample01,extra1",
        "barcode02,sample02,extra2",
        "barcode03,sample03,*extra3",
      ],
      {
        en: "File contains invalid character in extra column: *",
        fr: "Le fichier contient un caractère invalide dans la colonne extra : *",
        pt: "O ficheiro contém um caractere inválido na coluna extra: *",
      },
      true,
    );
  });

  test("does not error if additional column contains invalid char, where allMetadataToHeader is false", () => {
    expectSuccess(
      [
        "barcode,sample,extra",
        "barcode01,sample01,extra1",
        "barcode02,sample02,extra2",
        "barcode03,sample03,*extra3",
      ],
      false,
    );
  });

  test("error if sample column contains invalid char", () => {
    // Should errror whether or not allMetadataToHeader is true
    const content = [
      "barcode,sample,extra",
      "barcode01,sample01,extra1",
      "barcode02,sample02,extra2",
      "barcode03,sample|03,extra3",
    ];
    const expectedErrors = {
      en: "File contains invalid character in sample column: |",
      fr: "Le fichier contient un caractère invalide dans la colonne sample : |",
      pt: "O ficheiro contém um caractere inválido na coluna sample: |",
    };

    expectError(content, expectedErrors, true);
    expectError(content, expectedErrors, false);
  });

  test("errors on invalid barcode", () => {
    expectError(
      [
        "barcode,sample",
        "barcode01,sample01",
        "barcode02a,sample02",
        "barcode03,sample03",
      ],
      {
        en: "Invalid barcode: barcode02a",
        fr: "Code-barres invalide : barcode02a",
        pt: "Código de barras inválido: barcode02a",
      },
    );
  });

  test("errors on duplicate barcode", () => {
    expectError(
      [
        "barcode,sample",
        "barcode01,sample01",
        "barcode02,sample02",
        "barcode01,sample03",
      ],
      {
        en: "File contains duplicated barcode: barcode01",
        fr: "Le fichier contient un code-barres en double : barcode01",
        pt: "O ficheiro contém um código de barras duplicado: barcode01",
      },
    );
  });

  test("errors if 0 non-header rows", () => {
    expectError(["barcode,sample"], {
      en: "File contains 0 rows",
      fr: "Le fichier contient 0 lignes",
      pt: "O ficheiro contém 0 linhas",
    });
  });

  test("errors if empty file", () => {
    expectError([], {
      en: "File is missing required columns: sample, barcode",
      fr: "Le fichier ne contient pas les colonnes obligatoires suivantes : sample, barcode",
      pt: "O ficheiro não tem as colunas obrigatórias: sample, barcode",
    });
  });
});
