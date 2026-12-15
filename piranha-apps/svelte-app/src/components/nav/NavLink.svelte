<script lang="ts">
  import * as NavigationMenu from "$lib/shadcn/ui/navigation-menu";
  import { m } from "../../paraglide/messages";
  import type { MessageKey } from "$lib/piranhaProvider/basePiranhaProvider.svelte";
  import type { SimpleTranslation } from "../../types";
  import type { RouterContext } from "svelte-tiny-router";

  let {
    route,
    textKey,
    router,
  }: { route: string; textKey: string; router: RouterContext } = $props();
  const navigate = (route: string): void => {
    router.navigate(route);
  };

  const isCurrentRoute = (route: string): boolean => route == router.path;
</script>

<NavigationMenu.Item>
  <NavigationMenu.Link
    class="nav-link rounded-none {isCurrentRoute(route)
      ? 'current-nav-route'
      : ''}"
    data-testid={`nav-${textKey}`}
    onSelect={() => navigate(route)}
  >
    {(m[textKey as MessageKey] as SimpleTranslation)()}
  </NavigationMenu.Link>
</NavigationMenu.Item>
