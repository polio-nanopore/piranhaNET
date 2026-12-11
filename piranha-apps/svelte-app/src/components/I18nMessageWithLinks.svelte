<script lang="ts">
  import { ParaglideMessage } from "@inlang/paraglide-js-svelte";
  import { m } from "../paraglide/messages";

  const { messageKey }: { messageKey: keyof typeof m } = $props();
</script>

<div>
  <!-- We don't need inputs here but empty value makes type check complain so cast to any -->
  <!-- eslint-disable @typescript-eslint/no-explicit-any -->
  <ParaglideMessage message={m[messageKey]} inputs={{} as any}>
    {#snippet link({ children, options })}
      <!-- eslint-disable svelte/no-navigation-without-resolve -->
      <a href={options.to} target="_blank" class="text-blue-600">
        {@render children?.()}
      </a>
    {/snippet}
  </ParaglideMessage>
</div>
