import { mount } from 'svelte';
import App from './App.svelte';

// Mount the Svelte app to the #app element
mount(App, {
  target: document.getElementById('app')
});
