import { describe, expect, test, beforeEach, vi } from "vitest";
import RunRelatedComponentInTestContext from "./RunRelatedComponentInTestContext.svelte";
import { initialiseStore, settings } from "$lib/store.svelte.js";
import { i18n } from "$lib/i18n.svelte";
import {
  expectTranslations,
  mockPersistentSettingsStore,
  renderInI18nTestContext,
  expectErrorFor,
} from "../../utils";
import userEvent from "@testing-library/user-event/dist/cjs/index.js";
import { render, screen } from "@testing-library/svelte";
import { persistentSettingsStore } from "$lib/persistentSettingsStore";
import { type PiranhaSettingsElectron } from "../../../../src/types";

describe("UserSettings", () => {
  beforeEach(() => {
    i18n.lang = "en";
  });

  const testRendersCommonFieldsAsExpected = async (): Promise<void> => {
    await expectTranslations(
      (text) =>
        expect((screen.getByLabelText(text) as HTMLInputElement).value).toBe(
          "Test User",
        ),
      { en: /User name/, fr: /Nom d'utilisateur/, pt: /Nome de utilizador/ },
    );
    await expectTranslations(
      (text) =>
        expect((screen.getByLabelText(text) as HTMLInputElement).value).toBe(
          "Test Inst",
        ),
      { en: /Institute/, fr: /Institut/, pt: /Instituto/ },
    );
  };

  describe("electron mode", () => {
    beforeEach(() => {
      initialiseStore("electron");
      settings.userName = "Test User";
      settings.institute = "Test Inst";
      (settings as PiranhaSettingsElectron).outputFolderPath = "/testOut";
    });

    test("renders values as expected", async () => {
      renderInI18nTestContext(RunRelatedComponentInTestContext, {
        props: { componentName: "UserSettings", errors: {} },
      });

      await testRendersCommonFieldsAsExpected();

      expect(screen.getByTestId("output-folder-field-value")).toHaveTextContent(
        "/testOut",
      );
      await expectTranslations(
        (text) => {
          expect(screen.getByLabelText(text)).toHaveAttribute(
            "id",
            "output-folder-field",
          );
        },
        {
          en: /Output folder/,
          fr: /Dossier de résultats/,
          pt: /Pasta de saída/,
        },
      );
    });

    test("renders errors as expected", () => {
      const errors = {
        userName: ["User name error"],
        institute: ["Institute error"],
        outputFolderPath: ["Output error"],
      };
      renderInI18nTestContext(RunRelatedComponentInTestContext, {
        props: { componentName: "UserSettings", errors },
      });
      expectErrorFor("user-name-field", "User name error");
      expectErrorFor("institute-field", "Institute error");
      expectErrorFor("output-folder-field", "Output error");
    });

    test("handles updates as expected", async () => {
      const onchange = vi.fn();
      const user = userEvent.setup();
      mockPersistentSettingsStore({});

      const mockShowFileDialog = vi.fn().mockImplementation(() => "/newOut");
      (window as any).api = {
        showFileDialog: mockShowFileDialog,
      };

      render(RunRelatedComponentInTestContext, {
        props: { componentName: "UserSettings", onchange, errors: {} },
      });

      const nameField = screen.getByLabelText("User name");
      await user.clear(nameField);
      await user.type(nameField, "New name");
      expect(settings.userName).toBe("New name");
      expect(onchange).toHaveBeenCalledTimes(9);
      expect(
        persistentSettingsStore.saveUserSettingsElectron,
      ).toHaveBeenLastCalledWith({
        ...settings,
        userName: "New name",
        institute: "Test Inst",
        outputFolderPath: "/testOut",
      });

      const instField = screen.getByLabelText("Institute");
      await user.clear(instField);
      await user.type(instField, "New Inst");
      expect(settings.institute).toBe("New Inst");
      expect(onchange).toHaveBeenCalledTimes(18);
      expect(
        persistentSettingsStore.saveUserSettingsElectron,
      ).toHaveBeenLastCalledWith({
        ...settings,
        userName: "New name",
        institute: "New Inst",
        outputFolderPath: "/testOut",
      });

      await user.click(screen.getByLabelText("Output folder"));
      expect((settings as PiranhaSettingsElectron).outputFolderPath).toBe(
        "/newOut",
      );
      expect(onchange).toHaveBeenCalledTimes(19);
      expect(
        persistentSettingsStore.saveUserSettingsElectron,
      ).toHaveBeenLastCalledWith({
        ...settings,
        userName: "New name",
        institute: "New Inst",
        outputFolderPath: "/newOut",
      });
    });
  });

  describe("web mode", () => {
    beforeEach(() => {
      initialiseStore("web");
      settings.userName = "Test User";
      settings.institute = "Test Inst";
    });

    test("renders values as expected", async () => {
      renderInI18nTestContext(RunRelatedComponentInTestContext, {
        props: { componentName: "UserSettings", errors: {} },
      });
      await testRendersCommonFieldsAsExpected();
      expect(screen.queryByTestId("output-folder-field")).toBeNull();
      expect(screen.queryByTestId("output-folder-field-value")).toBeNull();
    });

    test("handles updates as expected", async () => {
      const onchange = vi.fn();
      const user = userEvent.setup();
      mockPersistentSettingsStore({});

      const mockShowFileDialog = vi.fn().mockImplementation(() => "/newOut");
      (window as any).api = {
        showFileDialog: mockShowFileDialog,
      };

      render(RunRelatedComponentInTestContext, {
        props: { componentName: "UserSettings", onchange, errors: {} },
      });

      const nameField = screen.getByLabelText("User name");
      await user.clear(nameField);
      await user.type(nameField, "New name");
      expect(settings.userName).toBe("New name");
      expect(onchange).toHaveBeenCalledTimes(9);
      expect(
        persistentSettingsStore.saveUserSettingsWeb,
      ).toHaveBeenLastCalledWith({
        ...settings,
        userName: "New name",
        institute: "Test Inst",
      });

      const instField = screen.getByLabelText("Institute");
      await user.clear(instField);
      await user.type(instField, "New Inst");
      expect(settings.institute).toBe("New Inst");
      expect(onchange).toHaveBeenCalledTimes(18);
      expect(
        persistentSettingsStore.saveUserSettingsWeb,
      ).toHaveBeenLastCalledWith({
        ...settings,
        userName: "New name",
        institute: "New Inst",
      });
    });
  });
});
