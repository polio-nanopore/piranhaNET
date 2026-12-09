<script lang="ts">
  import * as Select from "$lib/shadcn/ui/select";
  import * as Tooltip from "$lib/shadcn/ui/tooltip"
  import { Button } from "$lib/shadcn/ui/button";
  import { m } from "../../paraglide/messages";
  import {appState} from "$lib/store.svelte";
  import {X} from "@lucide/svelte";

  let {
    id,
    value = $bindable(), // expect the value to be a comma separated string
    onchange
  }: {
    id: string,
    value: string,
    onchange: () => void,
  } = $props();

  const updateValue = (newArray): void => {
    value = newArray.join(",");
    onchange();
  };

</script>
<div id={`${id}-container`} class="flex">
  <Select.Root
    type="multiple"
    bind:value={
      () => (value.length ? value.split(",") : []),
      updateValue
    }
    class="flex-1">
    <Select.Trigger class="w-full">
        {appState.availableSampleNames.length ? value || m.noSelectedControlSamples() : m.noAvailableSamples()}
    </Select.Trigger>
    <Select.Content>
      {#each appState.availableSampleNames as sample (sample)}
        <Select.Item value={sample}>
          {sample}
        </Select.Item>
      {/each}
    </Select.Content>
  </Select.Root>
  {#if value.length}
    <Tooltip.Root>
      <Tooltip.Trigger>
        <Button variant="ghost" size="xs" onclick={() => {updateValue([])}} aria-label={m.clearValue()}>
          <X strokeWidth={3}></X>
        </Button>
      </Tooltip.Trigger>
      <Tooltip.Content>
        <p>{m.clearValue()}</p>
      </Tooltip.Content>
    </Tooltip.Root>
  {/if}
</div>
