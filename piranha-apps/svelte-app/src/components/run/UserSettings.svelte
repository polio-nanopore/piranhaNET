<script lang="ts">
  import { m } from "../../paraglide/messages";
  import FormField from "../forms/FormField.svelte";
  import FileSelect from "../forms/FileSelect.svelte";
  import { Input } from "$lib/shadcn/ui/input";
  import { appState, settings, isWeb } from "$lib/store.svelte";
  import { persistentSettingsStore } from "$lib/persistentSettingsStore";
  import type {
    UserSettingsCommon,
    UserSettingsWeb,
    UserSettingsElectron,
  } from "../../types";

  const { errors, onchange } = $props();

  const handleChange = (): void => {
    if (isWeb()) {
      persistentSettingsStore.saveUserSettingsWeb(settings as UserSettingsWeb);
    } else {
      persistentSettingsStore.saveUserSettingsElectron(
        settings as UserSettingsElectron,
      );
    }
    onchange();
  };
</script>

<FormField
  label={m.settingUserName()}
  help={m.helpSettingUserName()}
  error={errors.userName}
  labelFor="user-name-field"
>
  <Input
    id="user-name-field"
    bind:value={(settings as UserSettingsCommon).userName}
    oninput={handleChange}
  ></Input>
</FormField>
<FormField
  label={m.settingInstitute()}
  help={m.helpSettingInstitute()}
  error={errors.institute}
  labelFor="institute-field"
>
  <Input
    id="institute-field"
    bind:value={(settings as UserSettingsCommon).institute}
    oninput={handleChange}
  ></Input>
</FormField>
{#if !isWeb()}
  <FormField
    label={m.settingOutputFolder()}
    help={m.helpSettingOutputFolder()}
    error={errors.outputFolderPath}
    labelFor="output-folder-field"
  >
    <FileSelect
      id="output-folder-field"
      mode={appState.mode!}
      title={m.settingOutputFolder()}
      selectFolder={true}
      onchange={handleChange}
      bind:value={(settings as UserSettingsElectron).outputFolderPath}
    ></FileSelect>
  </FormField>
{/if}
