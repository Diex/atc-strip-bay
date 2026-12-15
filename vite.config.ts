import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit({
    adapter: adapter(),
    csp: { directives: {
      'default-src': ['self'], 'img-src': ['self', 'data:'],
      'object-src': ['none'], 'base-uri': ['none'],
      'frame-src': ['none'], 'form-action': ['none']
    } }
  })]
});
