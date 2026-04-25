import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vercel-specific Vite config (excludes Cloudflare plugin)
export default defineConfig({
    base: '/',
    build: {
        assetsDir: 'assets',
    },
    plugins: [react()],
});

