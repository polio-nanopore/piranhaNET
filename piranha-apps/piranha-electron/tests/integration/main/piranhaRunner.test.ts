import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { PiranhaRunner } from "../../../src/main/piranhaRunner";
import { Writable } from "node:stream";
import * as fs from "fs";
import * as AnsiParser from "ansi-parser";
import pkg from "../../../../package.json" with { type: "json" };

const { piranhaVersion } = pkg;

describe("piranhaRunner", () => {
  const runner = new PiranhaRunner("polionanopore/piranha", piranhaVersion);

  const getWritableWithBuffer = (): {
    writable: Writable;
    readBuffer: () => string;
  } => {
    const chunks = [];
    const writable = new Writable({
      write(chunk, encoding, callback) {
        chunks.push(chunk);
        callback();
      },
    });
    const readBuffer = (): string => Buffer.concat(chunks).toString();
    return { writable, readBuffer };
  };

  const runPiranha = async (
    samplesFileName = "samples.csv",
    abortController = new AbortController(),
  ): Promise<string[]> => {
    const pullOutput = getWritableWithBuffer();
    await runner.pullPiranhaImage(pullOutput.writable);
    let outputText = pullOutput.readBuffer();
    expect(outputText).toContain("Pulling from polionanopore/piranha");

    const runOutput = getWritableWithBuffer();
    const testDataPath = join(
      __dirname,
      "../../../../../test-data/multiple_samples",
    );
    const testOutputPath = join(__dirname, "../../../../../test-results");

    const testPhyloDataFolderPath = join(__dirname, "../../../../../test-data/supp_data");

    if (!fs.existsSync(testOutputPath)) {
      fs.mkdirSync(testOutputPath);
    }

    try {
      await runner.runPiranha(
        {
          runName: "test_name",
          notes: "test notes",
          samplesFilePath: join(testDataPath, samplesFileName),
          minKnowFolderPath: join(testDataPath, "minknow"),
          phyloDataFolderPath: testPhyloDataFolderPath,
          outputFolderPath: testOutputPath,
          threads: 10,
          //run settings
          positiveControl: "pos",
          negativeControl: "neg",
          protocol: "stool",
          //piranha output settings
          orientation: "horizontal",
          outputPrefix: "testOut",
          overwriteOutput: true,
          outputIntermediateFiles: true,
          allMetadataToHeader: true,
          dateStamp: true,
          //user settings
          institute: "Test Institute",
          userName: "Test User",
          lang: "fr",
        },
        runOutput.writable,
        abortController.signal,
      );
    } catch (e) {
      // Useful for debugging
      console.log("Error during Piranha Run test, dumping log:");
      console.log(runOutput.readBuffer());
      throw e;
    }

    outputText = runOutput.readBuffer();
    outputText = AnsiParser.removeAnsi(outputText);
    return outputText;
  };

  test("can pull and run docker image", async () => {
    const outputText = await runPiranha();
    expect(outputText).toContain("Poliovirus Investigation Resource"); //starts run
    expect(outputText).toContain("Setting runname: test_name");
    expect(outputText).toContain("Setting notes: test_notes");
    // run settings
    expect(outputText).toContain("Setting positive_control: pos");
    expect(outputText).toContain("Setting negative_control: neg");
    expect(outputText).toContain("Setting run_phylo: True");
    expect(outputText).toContain("Setting supplementary_datadir: /data/run_data/supplementary_data_dir");
    // piranha output settings
    expect(outputText).toContain("Setting overwrite: True");
    expect(outputText).toContain("Setting no_temp: True");
    expect(outputText).toContain("Setting all_metadata_to_header: True");
    expect(outputText).toContain("Setting datestamp: True");
    // user settings
    expect(outputText).toContain("Setting username: Test_User");
    expect(outputText).toContain("Setting institute: Test_Institute");
    expect(outputText).toContain("Setting language: French");
    expect(outputText).toMatch(
      /Generating: \/data\/run_data\/output\/piranha_output_\d{4}-\d{2}-\d{2}\/report.html/,
    ); //output report

    // In all cases, piranhaImageIsLoaded should now return true
    const imageIsLoaded = await runner.piranhaImageIsLoaded();
    expect(imageIsLoaded).toBe(true);
  }, 480_000); // This will take a while!

  test("throws error if piranha run finishes with non-zero exit code", async () => {
    await expect(runPiranha("badSamples.csv")).rejects.toThrow(
      "Piranha finished with non-zero exit code 255",
    );
  }, 30_000);

  test("throws expected error when piranha run is cancelled", async () => {
    const abortController = new AbortController();
    const runPromise = runPiranha("samples.csv", abortController);
    // wait a second to allow helper method to start the run
    await new Promise((resolve) => setTimeout(resolve, 2000));
    abortController.abort();
    await expect(runPromise).rejects.toThrow();
  }, 30_000);
});
