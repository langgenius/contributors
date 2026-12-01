import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  return {
    base: './',
    define: {
      __SOURCE_REPOSITORY__: JSON.stringify(env.SOURCE_REPOSITORY || 'langgenius/dify')
    }
  }
})
