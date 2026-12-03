<script lang="ts">
  import { m } from "../../paraglide/messages";
  import { Button } from "$lib/shadcn/ui/button";
  import { Input } from "$lib/shadcn/ui/input";
  import { Textarea } from "$lib/shadcn/ui/textarea";
  import FormField from "../forms/FormField.svelte";
  import {
    runParameters,
    settings,
    appState,
    webFiles,
    isWeb,
  } from "$lib/store.svelte";
  import {
    createPiranhaRunOptionsWeb,
    createPiranhaRunOptionsElectron,
  } from "../../types";
  import { piranhaProvider } from "$lib/piranhaProvider/piranhaProvider.svelte";
  import FileSelect from "../forms/FileSelect.svelte";
  import {
    runParametersSchemaElectron,
    runParametersSchemaWeb,
  } from "./RunFormSchema";
  import Settings from "./Settings.svelte";
  import { i18n } from "$lib/i18n.svelte";
  import { PiranhaWebProvider } from "$lib/piranhaProvider/piranhaWebProvider.svelte";
  import { PiranhaElectronProvider } from "$lib/piranhaProvider/piranhaElectronProvider.svelte";
  import { validateSamplesFile, validateControlSample } from "../../lib/validation";

  let errors = $state<Record<string, string[]>>({});

  let schema = isWeb()
    ? runParametersSchemaWeb()
    : runParametersSchemaElectron();

  // Add sample file validation to the schema, which needs to be implemented differently in web/electron mode
  schema = schema.superRefine(async (data, ctx) => {
    const filePath = data.samplesFilePath;
    if (filePath) {
      let error;
      let samplesFileText;
      let availableSamples = [];
      try {
        if (isWeb()) {
          samplesFileText = await webFiles.samplesFileList[0].text();
        } else {
          samplesFileText = await (
            piranhaProvider as PiranhaElectronProvider
          ).readTextFile(filePath);
        }
      } catch (e) {
        error = m.formsErrorSamplesFileUnreadable({ error: e.message });
      }

      // Validate file text
      if (!error) {
        const validateResult = validateSamplesFile(
          samplesFileText,
          settings.allMetadataToHeader,
        );
        if (!validateResult.success) {
          error = `${validateResult.message}. ${m.formsErrorSamplesFileFixFile()}`;
        } else {
          availableSamples = validateResult.sampleNames;
        }
      }
      availableSamples.sort();
      appState.availableSampleNames = availableSamples;
      if (error) {
        ctx.addIssue({
          code: "custom",
          message: error,
          path: ["samplesFilePath"],
        });
      }

      // Having validated the sample file, also validate the controls, to check that they are in the list of available
      // samples.
      if (!error) {
        if (data.positiveControl) {
          const posControlResult = validateControlSample(data.positiveControl, availableSamples);
          if (!posControlResult.success) {
            ctx.addIssue({
              code: "custom",
              message: posControlResult.message,
              path: ["positiveControl"],
            });
          }
        }
        if (data.negativeControl) {
          const negControlResult = validateControlSample(data.negativeControl, availableSamples);
          if (!negControlResult.success) {
            ctx.addIssue({
              code: "custom",
              message: negControlResult.message,
              path: ["negativeControl"],
            });
          }
        }
      }
    }
  });

  async function validate(): Promise<boolean> {
    // Validate after every change after initial failed submit, so user
    // can see when form becomes valid, but doesn't get loads of errors
    // when they're first filling the form
    // Make a special case for samples file - even before we've done a
    // first submit we do want to validate and show errors for any changes since
    // this impacts whether there are any samples to select as positive or negative
    // controls in run settings.
    // The simplest way to do this is to always validate, but only show errors
    // for samples file pre-submit
    const result = await schema.safeParseAsync({
      ...runParameters,
      ...settings,
    });
    let fieldErrors = {};
    if (!result.success) {
      fieldErrors = result.error.flatten().fieldErrors;
      // Only show error for non-empty samples file with errors
      if (!appState.doneInitialSubmit) {
        if (fieldErrors.samplesFilePath &&
            runParameters.samplesFilePath) {
          fieldErrors = {samplesFilePath: fieldErrors.samplesFilePath}
        } else {
          fieldErrors = {};
        }
      }
    }
    errors = fieldErrors;
    appState.doneInitialValidate = true;
    return result.success;
  }

  async function onChange(): Promise<void> {
    await validate();
  }

  async function onSubmit(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    const valid = await validate();
    if (valid) {
      if (isWeb()) {
        const runOptions = createPiranhaRunOptionsWeb(
          runParameters,
          settings,
          i18n.lang,
        );
        // Do not await, so we get updates as they happen
        (piranhaProvider as PiranhaWebProvider).runPiranha(
          runOptions,
          webFiles.samplesFileList[0],
          webFiles.minknowFileList,
        );
      } else {
        const runOptions = createPiranhaRunOptionsElectron(
          runParameters,
          settings,
          i18n.lang,
        );
        await (piranhaProvider as PiranhaElectronProvider).runPiranha(
          runOptions,
        );
      }
    }
    appState.doneInitialSubmit = true;
  }

  // We may be reloading after a language change - validate in new language if initial submit has been done
  if (appState.doneInitialSubmit) {
    validate();
  }
</script>

<div data-testid="new-run-title">{m.newSequencingRun()}</div>
<form onsubmit={onSubmit}>
  <div
    id="scrolling-container"
    class="max-h-[calc(100vh-10rem)] overflow-y-auto px-2"
  >
    <FormField
      label={m.parameterName()}
      help={m.helpParameterName()}
      error={errors.runName}
      labelFor="name-field"
    >
      <Input
        id="name-field"
        bind:value={runParameters.runName}
        oninput={onChange}
      ></Input>
    </FormField>
    <FormField
      label={m.parameterSamplesFile()}
      help={m.helpParameterSamplesFile()}
      error={errors.samplesFilePath}
      labelFor="samples-file-field"
    >
      <FileSelect
        id="samples-file-field"
        mode={appState.mode}
        title={m.parameterSamplesFile()}
        selectFolder={false}
        filters={[{ name: "csv", extensions: ["csv"] }]}
        onchange={onChange}
        bind:value={runParameters.samplesFilePath}
        bind:fileListValue={webFiles.samplesFileList}
      ></FileSelect>
    </FormField>
    <FormField
      label={m.parameterMinKnowFolder()}
      help={m.helpParameterMinKnowFolder()}
      error={errors.minKnowFolderPath}
      labelFor="minknow-folder-field"
    >
      <FileSelect
        id="minknow-folder-field"
        mode={appState.mode}
        title={m.parameterMinKnowFolder()}
        selectFolder={true}
        onchange={onChange}
        bind:value={runParameters.minKnowFolderPath}
        bind:fileListValue={webFiles.minknowFileList}
      ></FileSelect>
    </FormField>
    <FormField
      label={m.parameterNotes()}
      help={m.helpParameterNotes()}
      error={errors.notes}
      labelFor="notes-field"
    >
      <Textarea
        id="notes-field"
        bind:value={runParameters.notes}
        onchange={onChange}
      ></Textarea>
    </FormField>
    <FormField
      label={m.parameterThreads()}
      help={m.helpParameterThreads()}
      error={errors.threads}
      labelFor="threads-field"
    >
      <Input
        id="threads-field"
        type="number"
        bind:value={runParameters.threads}
        oninput={onChange}
      ></Input>
    </FormField>
    <Settings {errors} onchange={onChange}></Settings>
  </div>
  <!-- Use mousedown for submit to avoid race conditions from logic which opens accordion sections in error - these
   prevent submit happening if newly fixed error has not been blurred-->
  <Button class="action float-end mt-2" onmousedown={onSubmit} data-testid="run"
    >{m.runPiranha()}
  </Button>
</form>
