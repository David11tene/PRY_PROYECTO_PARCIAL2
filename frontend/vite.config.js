import { defineConfig } from 'vite'

// Dev server listo para la red local.
// - `host: true` hace que Vite escuche en 0.0.0.0 (todas las interfaces)
// - Si el HMR (hot reload) falla desde otra máquina, añade `server.hmr.host` con la IP local del equipo (por ejemplo '192.168.1.10').
export default defineConfig({
  server: {
    host: true, // o '0.0.0.0'
    port: 5173,
    strictPort: false,
    // hmr: { host: '192.168.1.10' } // opcional: descomentar y poner tu IP si HMR no se conecta
  }
})
