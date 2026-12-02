<script lang="ts">
  import * as Select from "$lib/shadcn/ui/select";
  import { m } from "../../paraglide/messages";
  import {appState} from "$lib/store.svelte";

  let {
    value // expect the value to be a comma separated string
  }: {
    value: string
  } = $props();

</script>
<Select.Root
  type="multiple"
  bind:value={
    () => (value.split(",")),
    (newArray) => (value = newArray.join(","))
  }>
  <Select.Trigger class="w-full">
    {availableSampleNames.length ? value : m.noAvailableSamples()}
  </Select.Trigger>
  <Select.Content>
    {#each appState.availableSampleNames as sample (sample)}
      <Select.Item value={sample}>
        sample
      </Select.Item>
    {/each}
  </Select.Content>
</Select.Root>
