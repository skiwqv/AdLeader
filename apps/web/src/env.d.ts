/// <reference types="vite/client" />
/// <reference types="msw/vite/client" />

// for tools that read types without the Vue plugin, such as ESLint
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}

interface ImportMetaEnv {
  /** `real` talks to the server; anything else uses the in-browser mock API. */
  readonly VITE_API?: 'mock' | 'real'
}
