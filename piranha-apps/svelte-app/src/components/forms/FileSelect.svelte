<script lang="ts">
  import { Button } from "$lib/shadcn/ui/button";
  import { X } from "@lucide/svelte";
  import * as Tooltip from "$lib/shadcn/ui/tooltip";
  import { m } from "../../paraglide/messages";
  import type { AppMode } from "../../types";
  import type {
    FileDialogFilters,
    PiranhaElectronWindowAPI,
  } from "../../shared/types";

  let {
    mode,
    title,
    id,
    selectFolder,
    filters,
    allowClear,
    onchange,
    value = $bindable(),
    fileListValue = $bindable(),
  }: {
    mode: AppMode;
    title: string;
    id: string;
    selectFolder: boolean;
    filters?: FileDialogFilters;
    allowClear?: boolean;
    onchange: (value?: string, fileListValue?: FileList | null) => void;
    value: string;
    fileListValue?: FileList | null;
  } = $props();

  let fileInput;

  const updateValue = (newValue: string) => {
    value = newValue;
    if (onchange) {
      onchange(value);
    }
  };

  const showElectronDialog = async (): Promise<void> => {
    const selected = await (
      window.api as PiranhaElectronWindowAPI
    ).showFileDialog({
      title,
      selectFolder,
      filters,
      defaultPath: value,
    });
    if (selected !== null) {
      updateValue(selected);
    }
  };

  const showWebDialog = (): void => {
    if (fileInput) {
      fileInput.click();
    }
  };

  const onWebDialogChange = (e): void => {
    fileListValue = e.target.files;
    // convert list to string value for form validation and user feedback.
    if (fileListValue?.length) {
      if (selectFolder) {
        // We're using webkitdirectory so we don't get the folder name,
        // just the individual file entries. We can get the folder name from any entry's webkitRelativePath
        value = fileListValue[0].webkitRelativePath.split("/")[0];
      } else {
        value = fileListValue[0].name;
      }
    } else {
      value = "";
    }
    if (onchange) {
      onchange(value, fileListValue);
    }
  };

  const acceptExtensions = $derived(
    filters?.flatMap((f) => f.extensions.map((e) => `.${e}`)) || [],
  );

  let placeholder = $derived(
    selectFolder ? m.formsNoFolderChosen() : m.formsNoFileChosen(),
  );
</script>

<div id={`${id}-container`} class="flex">
  <Button
    {id}
    data-testid={id}
    class="rounded-r-none border-0"
    onclick={mode == "electron" ? showElectronDialog : showWebDialog}
    >{selectFolder ? m.formsChooseFolder() : m.formsChooseFile()}</Button
  >
  {#if mode == "web"}
    {#if selectFolder}
      <input
        bind:this={fileInput}
        data-testid={`folder-input-${title}`}
        type="file"
        webkitdirectory
        onchange={onWebDialogChange}
        style="display: none"
      />
    {:else}
      <input
        bind:this={fileInput}
        data-testid={`file-input-${title}`}
        type="file"
        accept={acceptExtensions.join(",")}
        onchange={onWebDialogChange}
        style="display: none"
      />
    {/if}
  {/if}
  <div
    data-testid={`${id}-value`}
    class="inline-block border border-input rounded-lg px-2.5 py-1 text-base w-full min-w-0 rounded-l-none border-l-0 text-sm font-light"
  >
    {value || placeholder}
    {#if allowClear && value}
      <Tooltip.Root>
        <Tooltip.Trigger class="float-right ml-2">
          <Button variant="ghost" size="xs" data-testid={`clear-button-${title}`} class="float-right" onclick={() => {updateValue('')}} aria-label={m.clearValue()}>
            <X strokeWidth={3}></X>
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>
          <p>{m.clearValue()}</p>
        </Tooltip.Content>
      </Tooltip.Root>
    {/if}
  </div>
</div>
