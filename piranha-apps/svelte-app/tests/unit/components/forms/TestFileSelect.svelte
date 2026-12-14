<script>
  import * as Tooltip from "$lib/shadcn/ui/tooltip";
  import FileSelect from "../../../../src/components/forms/FileSelect.svelte";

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
  } = $props();
</script>

<Tooltip.Provider>
  <FileSelect
    {mode}
    {title}
    {id}
    {selectFolder}
    {filters}
    {allowClear}
    {onchange}
    bind:value={value}
    bind:fileListValue={fileListValue}
  >
  </FileSelect>
</Tooltip.Provider>
