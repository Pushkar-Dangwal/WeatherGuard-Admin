import { defineConfig, loadEnv } from 'vite';
import type { ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function rewriteSessionCookies(proxy: ProxyOptions): void {
  proxy.configure = (proxyServer) => {
    proxyServer.on('proxyRes', (proxyRes) => {
      const cookies = proxyRes.headers['set-cookie'];
      if (!cookies) {
        return;
      }

      proxyRes.headers['set-cookie'] = cookies.map((cookie) =>
        cookie
          .replace(/;\s*Secure/gi, '')
          .replace(/;\s*SameSite=None/gi, '; SameSite=Lax'),
      );
    });
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiPort = env.API_PORT || '3000';
  const apiTarget = `http://localhost:${apiPort}`;

  const proxyOptions: ProxyOptions = {
    target: apiTarget,
    changeOrigin: true,
  };
  rewriteSessionCookies(proxyOptions);

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/auth': proxyOptions,
        '/users': { ...proxyOptions },
        '/admin': { ...proxyOptions },
      },
    },
  };
});
