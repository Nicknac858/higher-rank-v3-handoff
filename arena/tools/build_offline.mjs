// Build three linked file:// pages. Each carries its JS, CSS and fonts so no
// server is required. Keep the two walkouts on disk for native video playback.
import { build } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
for (const input of ['index.html', 'tournament.html', 'command.html', 'arena.html']) {
  await build({
    configFile: false,
    base: './',
    plugins: [viteSingleFile({ useRecommendedBuildConfig: false })],
    define: {
      __BUILD__: JSON.stringify(stamp),
      __STANDALONE__: 'false',
    },
    build: {
      outDir: 'dist-offline',
      emptyOutDir: input === 'index.html',
      copyPublicDir: input === 'index.html',
      assetsDir: 'media',
      assetsInlineLimit: file => !file.endsWith('.mp4'),
      cssCodeSplit: false,
      rolldownOptions: { input, output: { entryFileNames: '[name].js', codeSplitting: false } },
      target: 'es2020',
      chunkSizeWarningLimit: 2500,
    },
  });
}
