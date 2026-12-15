import {
  describe,
  expect,
  test,
  beforeEach,
  beforeAll,
  vi,
  type Mock,
} from "vitest";
import userEvent from "@testing-library/user-event";
import { render, waitFor } from "@testing-library/svelte";
import { validateSamplesFile } from "$lib/validation";
import RunRelatedComponentInTestContext from "./RunRelatedComponentInTestContext.svelte";
import {
  clearSettings,
  expectTranslations,
  mockChangeEventOnHTMLInputClick,
  renderInI18nTestContext,
} from "../../utils";
import { mockPiranhaProvider } from "../../MockPiranhaProvider.svelte";
import { screen } from "@testing-library/svelte";
import { i18n } from "$lib/i18n.svelte";
import {
  defaultRunParameters,
  runParameters,
  settings,
  appState,
  defaultPiranhaOutputSettingsElectron,
  defaultPiranhaOutputSettingsWeb,
  initialiseStore,
  isWeb,
} from "../../../../src/lib/store.svelte.js";
import {
  PiranhaProtocol,
  type PiranhaSettingsElectron,
} from "../../../../src/types";
import { BasePiranhaProvider } from "$lib/piranhaProvider/basePiranhaProvider.svelte";
import { PiranhaWebProvider } from "$lib/piranhaProvider/piranhaWebProvider.svelte";
import { PiranhaElectronProvider } from "$lib/piranhaProvider/piranhaElectronProvider.svelte";

vi.mock("../../../../src/lib/validation", () => ({
  validateSamplesFile: vi.fn(),
}));

describe("RunParameters", () => {
  const user = userEvent.setup();

  let piranhaProvider: BasePiranhaProvider;

  const initialiseParameters = (): void => {
    i18n.lang = "en";
    // reset runParameters in store
    const defaultValues = defaultRunParameters();
    // set user and run settings - they are tested elsewhere
    settings.userName = "Test User";
    settings.institute = "Test Institute";
    settings.positiveControl = "pos";
    settings.negativeControl = "neg";
    settings.allMetadataToHeader = true;

    if (!isWeb()) {
      (settings as PiranhaSettingsElectron).outputFolderPath = "/test/output";
    }

    Object.entries(defaultValues).forEach(([key, value]) => {
      (runParameters as any)[key] = value;
    });
  };

  const testRendersAsExpected = async (): Promise<void> => {
    renderInI18nTestContext(RunRelatedComponentInTestContext, {
      props: { componentName: "RunParameters" },
    });
    await expectTranslations(
      (text) =>
        expect(screen.getByLabelText(text)).toHaveAttribute("id", "name-field"),
      {
        en: "Name",
        fr: "Nom",
        pt: "Nome",
      },
    );
    await expectTranslations(
      (text) =>
        expect(screen.getByLabelText(text)).toHaveAttribute(
          "id",
          "samples-file-field",
        ),
      {
        en: /Samples file/,
        fr: /Fichier d’échantillons/,
        pt: /Ficheiro de amostras/,
      },
    );
    await expectTranslations(
      (text) =>
        expect(screen.getByLabelText(text)).toHaveAttribute(
          "id",
          "minknow-folder-field",
        ),
      {
        en: /MinKnow folder/,
        fr: /Dossier MinKnow/,
        pt: /Pasta MinKnow/,
      },
    );
    await expectTranslations(
      (text) =>
        expect(screen.getByLabelText(text)).toHaveAttribute(
          "id",
          "notes-field",
        ),
      {
        en: /Notes/,
        fr: /Notes/,
        pt: /Notas/,
      },
    );
    await expectTranslations(
      (text) => {
        const threadsInput = screen.getByLabelText(text) as HTMLInputElement;
        expect(threadsInput).toHaveAttribute("id", "threads-field");
        expect(threadsInput.value).toBe("10");
      },
      {
        en: /Analysis threads/,
        fr: /Threads d'analyse/,
        pt: /Fios de execução de análise/,
      },
    );
    await expectTranslations(
      (text) => expect(screen.getByTestId("run")).toHaveTextContent(text),
      {
        en: /Run/,
        fr: /Lancer/,
        pt: /Corra/,
      },
    );

    await expectTranslations(
      (text) => expect(screen.getByTestId("settings")).toHaveTextContent(text),
      {
        en: /Settings/,
        fr: /Paramètres/,
        pt: /Configurações/,
      },
    );
  };

  const testValidationWhenInvalid = async (): Promise<void> => {
    render(RunRelatedComponentInTestContext, {
      props: { componentName: "RunParameters" },
    });
    const expectNoErrors = (): void =>
      expect(screen.queryByText(/Required value/)).toBeNull();

    await expectNoErrors();

    // Fill in one value and blur - should see no error message for others
    await user.type(screen.getByLabelText("Name"), "test name for errors");
    await expectNoErrors();

    // Press Run button - should see errors
    await user.click(screen.getByTestId("run"));
    expect(screen.getAllByText(/Required value/).length).toBe(3);
    expect(
      (piranhaProvider as PiranhaElectronProvider | PiranhaWebProvider)
        .runPiranha,
    ).not.toHaveBeenCalled();
  };

  const mockShowFileDialog = (): void => {
    const mockShowFileDialog = vi.fn().mockImplementation((options) => {
      if (options.title == "Samples file") {
        return "/test/samples.csv";
      }
      if (options.title == "MinKnow folder") {
        return "/test/MinKnow";
      }
      throw new Error("unexpected title");
    });
    (window as any).api = {
      showFileDialog: mockShowFileDialog,
    };
  };

  beforeEach(() => {
    appState.doneInitialSubmit = false;
  });

  describe("electron mode", () => {
    beforeAll(async () => {
      clearSettings();
      initialiseStore("electron");
      piranhaProvider = await mockPiranhaProvider({});
    });

    beforeEach(async () => {
      initialiseParameters();
    });

    test("renders as expected", async () => {
      await testRendersAsExpected();
    });

    test("does not validate before Run button pressed, and does not submit Run if form is not valid", async () => {
      await testValidationWhenInvalid();
    });

    test("submits run if form is validly completed", async () => {
      const electronProvider = piranhaProvider as PiranhaElectronProvider;
      vi.mocked(validateSamplesFile).mockImplementation(() => ({
        success: true,
      }));

      mockShowFileDialog();
      (electronProvider.readTextFile as Mock).mockImplementation(
        () => "test content",
      );

      render(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });

      await user.type(screen.getByLabelText("Name"), "test name");
      await user.click(screen.getByLabelText("Samples file"));
      await user.click(screen.getByLabelText("MinKnow folder"));
      await user.type(screen.getByLabelText("Notes"), "test notes");
      await user.click(screen.getByTestId("run"));
      expect(electronProvider.readTextFile).toHaveBeenCalledWith(
        "/test/samples.csv",
      );
      expect(validateSamplesFile).toHaveBeenCalledWith("test content", true);

      expect(electronProvider.runPiranha).toHaveBeenCalledOnce();
      expect(electronProvider.runPiranha).toHaveBeenCalledWith({
        runName: "test name",
        notes: "test notes",
        samplesFilePath: "/test/samples.csv",
        minKnowFolderPath: "/test/MinKnow",
        threads: 10,
        protocol: PiranhaProtocol.Stool,
        positiveControl: "pos",
        negativeControl: "neg",
        userName: "Test User",
        institute: "Test Institute",
        outputFolderPath: "/test/output",
        lang: "en",
        ...defaultPiranhaOutputSettingsElectron,
        allMetadataToHeader: true,
      });
    });

    test("gets run parameters from store", () => {
      runParameters.runName = "store name";
      runParameters.notes = "store notes";
      runParameters.samplesFilePath = "/store/samples.csv";
      runParameters.minKnowFolderPath = "/store/MinKnow";
      runParameters.threads = 11;
      render(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });
      expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe(
        "store name",
      );
      expect(screen.getByTestId("samples-file-field-value")).toHaveTextContent(
        "/store/samples.csv",
      );
      expect(
        screen.getByTestId("minknow-folder-field-value"),
      ).toHaveTextContent("/store/MinKnow");
      expect((screen.getByLabelText("Notes") as HTMLInputElement).value).toBe(
        "store notes",
      );
      expect(
        (screen.getByLabelText("Analysis threads") as HTMLInputElement).value,
      ).toBe("11");
    });

    test("Shows error if analysis threads value is too low, too high or not an integer", async () => {
      render(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });
      await user.click(screen.getByTestId("run")); // Do initial run click to trigger auto validation on value change

      const threadsInput = screen.getByLabelText("Analysis threads");
      await user.clear(threadsInput);
      await user.type(threadsInput, "-1");
      expect(screen.getByTestId("threads-field-error")).toHaveTextContent(
        /Value must be between 1 and 20/,
      );

      await user.clear(threadsInput);
      await user.type(threadsInput, "5.5");
      expect(screen.getByTestId("threads-field-error")).toHaveTextContent(
        /Value must be a whole number/,
      );

      await user.clear(threadsInput);
      await user.type(threadsInput, "21");
      expect(screen.getByTestId("threads-field-error")).toHaveTextContent(
        /Value must be between 1 and 20/,
      );
    });

    test("validates on load if initial submit has been done", async () => {
      vi.mocked(validateSamplesFile).mockImplementation(() => ({
        success: true,
      }));
      runParameters.threads = 21;
      appState.doneInitialSubmit = true;
      render(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });
      await waitFor(() => {
        expect(screen.getByTestId("threads-field-error")).toHaveTextContent(
          /Value must be between 1 and 20/,
        );
      });
    });

    test("displays error when sample file cannot be read for validation", async () => {
      mockShowFileDialog();

      const electronProvider = piranhaProvider as PiranhaElectronProvider;
      (electronProvider.readTextFile as Mock).mockImplementation(() => {
        throw new Error("Unreadable test file");
      });

      render(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });

      await user.click(screen.getByLabelText("Samples file"));
      await user.click(screen.getByTestId("run"));

      expect(
        (piranhaProvider as PiranhaElectronProvider).readTextFile,
      ).toHaveBeenCalledWith("/test/samples.csv");
      expect(screen.getByTestId("samples-file-field-error")).toHaveTextContent(
        /Unable to read samples file: Unreadable test file/,
      );
      expect(validateSamplesFile).not.toHaveBeenCalled();
    });

    test("displays error when sample file fails validation", async () => {
      vi.mocked(validateSamplesFile).mockImplementation(() => ({
        success: false,
        message: "bad content",
      }));

      mockShowFileDialog();

      const electronProvider = piranhaProvider as PiranhaElectronProvider;
      (electronProvider.readTextFile as Mock).mockImplementation(
        () => "test content",
      );

      renderInI18nTestContext(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });

      await user.click(screen.getByLabelText("Samples file"));
      await user.click(screen.getByTestId("run"));

      expect(validateSamplesFile).toHaveBeenCalledWith("test content", true);
      await expectTranslations(
        (text) => {
          expect(
            screen.getByTestId("samples-file-field-error"),
          ).toHaveTextContent(text);
        },
        {
          en: "bad content. Fix file and retry run.",
          fr: "bad content. Corrigez le fichier et relancez l'exécution.",
          pt: "bad content. Corrija o ficheiro e tente executar novamente.",
        },
      );
    });
  });

  describe("web mode", () => {
    beforeAll(async () => {
      clearSettings();
      initialiseStore("web");
      piranhaProvider = await mockPiranhaProvider({});
    });

    beforeEach(async () => {
      initialiseParameters();
    });

    test("renders as expected", async () => {
      await testRendersAsExpected();
    });

    test("does not validate before Run button pressed, and does not submit Run if form is not valid", async () => {
      await testValidationWhenInvalid();
    });

    test("submits run if form is validly completed", async () => {
      vi.mocked(validateSamplesFile).mockImplementation(() => ({
        success: true,
      }));
      render(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });

      // Set up the FileSelect values
      const samplesInput = screen.getByTestId("file-input-Samples file");
      const samplesFile = new File(["test content"], "samples.csv", {
        type: "text/plain",
      });
      mockChangeEventOnHTMLInputClick(samplesInput as HTMLInputElement, [
        samplesFile,
      ]);

      const minknowFolderInput = screen.getByTestId(
        "folder-input-MinKnow folder",
      );
      const minknowFileList = [
        new File(["test content"], "file1.fastq", { type: "text/plain" }),
        new File(["more test content"], "file2.fastq", { type: "text/plain" }),
      ];
      minknowFileList.forEach((f) => {
        Object.defineProperty(f, "webkitRelativePath", {
          writable: false,
          value: `testFolder/${f.name}`,
        });
      });
      mockChangeEventOnHTMLInputClick(
        minknowFolderInput as HTMLInputElement,
        minknowFileList,
      );

      await user.type(screen.getByLabelText("Name"), "test name");
      await user.click(screen.getByLabelText("Samples file"));
      await user.click(screen.getByLabelText("MinKnow folder"));
      await user.type(screen.getByLabelText("Notes"), "test notes");
      await user.click(screen.getByTestId("run"));

      expect(
        (piranhaProvider as PiranhaWebProvider).runPiranha,
      ).toHaveBeenCalledOnce();
      const expectedOptions = {
        runName: "test name",
        notes: "test notes",
        threads: 10,
        protocol: PiranhaProtocol.Stool,
        positiveControl: "pos",
        negativeControl: "neg",
        userName: "Test User",
        institute: "Test Institute",
        lang: "en",
        ...defaultPiranhaOutputSettingsWeb,
        allMetadataToHeader: true,
      };

      expect(validateSamplesFile).toHaveBeenCalledWith("test content", true);
      expect(
        (piranhaProvider as PiranhaWebProvider).runPiranha,
      ).toHaveBeenCalledWith(expectedOptions, samplesFile, minknowFileList);
    });

    test("displays error when sample file cannot be read for validation", async () => {
      render(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });

      // Set up the FileSelect values
      const samplesInput = screen.getByTestId("file-input-Samples file");
      const samplesFile = new File(["test content"], "samples.csv", {
        type: "text/plain",
      });
      vi.spyOn(samplesFile, "text").mockImplementation(() => {
        throw new Error("cannot read text");
      });
      mockChangeEventOnHTMLInputClick(samplesInput as HTMLInputElement, [
        samplesFile,
      ]);
      await user.click(screen.getByLabelText("Samples file"));
      await user.click(screen.getByTestId("run"));

      expect(screen.getByTestId("samples-file-field-error")).toHaveTextContent(
        /Unable to read samples file: cannot read text/,
      );
      expect(validateSamplesFile).not.toHaveBeenCalled();
    });

    test("displays error when sample file fails validation", async () => {
      vi.mocked(validateSamplesFile).mockImplementation(() => ({
        success: false,
        message: "bad content",
      }));
      render(RunRelatedComponentInTestContext, {
        props: { componentName: "RunParameters" },
      });

      // Set up the FileSelect values
      const samplesInput = screen.getByTestId("file-input-Samples file");
      const samplesFile = new File(["test content"], "samples.csv", {
        type: "text/plain",
      });
      mockChangeEventOnHTMLInputClick(samplesInput as HTMLInputElement, [
        samplesFile,
      ]);
      await user.click(screen.getByLabelText("Samples file"));
      await user.click(screen.getByTestId("run"));
      expect(screen.getByTestId("samples-file-field-error")).toHaveTextContent(
        /bad content/,
      );
    });
  });
});
