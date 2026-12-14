import { describe, expect, test, vi } from "vitest";
import { persistentSettingsStore } from "$lib/persistentSettingsStore";

describe("persistentSettingsStore", () => {
  const mockSetItem = vi.spyOn(Storage.prototype, "setItem");

  const testUserSettingsWeb = {
    userName: "Test User",
    institute: "Test Inst",
  };

  const testUserSettingsElectron = {
    ...testUserSettingsWeb,
    outputFolderPath: "/testOut",
  };

  const testRunSettingsWeb = {
    protocol: "isolate",
    positiveControl: "pos",
    negativeControl: "neg",
  };

  const testRunSettingsElectron = {
    ...testUserSettingsWeb,
    phyloDataFolderPath: "./testSuppData"
  };

  test("can save userSettings for web", () => {
    persistentSettingsStore.saveUserSettingsWeb({
      ...testUserSettingsWeb,
      someOtherKey: "some value",
    });
    expect(mockSetItem).toHaveBeenCalledWith(
      "userSettings",
      JSON.stringify(testUserSettingsWeb),
    );
  });

  test("can save userSettings for electron", () => {
    persistentSettingsStore.saveUserSettingsElectron({
      ...testUserSettingsElectron,
      someOtherKey: "some value",
    });
    expect(mockSetItem).toHaveBeenCalledWith(
      "userSettings",
      JSON.stringify(testUserSettingsElectron),
    );
  });

  test("can load userSettings", () => {
    const mockGetItem = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => JSON.stringify(testUserSettingsElectron));
    const result = persistentSettingsStore.loadUserSettings();
    expect(result).toStrictEqual(testUserSettingsElectron);
    expect(mockGetItem).toHaveBeenCalledWith("userSettings");
  });

  test("returns null on load userSettings if none are stored", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => null);
    const result = persistentSettingsStore.loadUserSettings();
    expect(result).toBeNull();
  });

  test("can save runSettings for web", () => {
    persistentSettingsStore.saveRunSettings({
      ...testRunSettingsWeb,
      someOtherKey: "some value",
    });
    expect(mockSetItem).toHaveBeenCalledWith(
      "runSettings",
      JSON.stringify(testRunSettingsWeb),
    );
  });

  test("can save runSettings for electron", () => {
    persistentSettingsStore.saveRunSettings({
      ...testRunSettingsElectron,
      someOtherKey: "some value",
    });
    expect(mockSetItem).toHaveBeenCalledWith(
      "runSettings",
      JSON.stringify(testRunSettingsElectron),
    );
  });

  test("can load runSettings", () => {
    const mockGetItem = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => JSON.stringify(testRunSettings));
    const result = persistentSettingsStore.loadRunSettings();
    expect(result).toStrictEqual(testRunSettings);
    expect(mockGetItem).toHaveBeenCalledWith("runSettings");
  });

  test("returns null on load runSettings if none are stored", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => null);
    const result = persistentSettingsStore.loadRunSettings();
    expect(result).toBeNull();
  });
});
