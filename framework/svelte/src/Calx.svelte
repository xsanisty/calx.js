<script>
  import { setContext } from 'svelte';
  import { writable } from 'svelte/store';

  export let autoCalculate = true;

  const workbooks = writable(new Map());

  setContext('calx', {
    workbooks,
    autoCalculate
  });
</script>

<div class="calx-container">
  <slot />
</div>

<style>
  .calx-container {
    width: 100%;
  }
</style>
