import {defineConfig} from 'vite';
// 兩個頁面：index.html（進入庭院）與 showcase.html（3D 導覽）
export default defineConfig({
  base:'/xinan-garden-2026/',
  build:{
    target:['chrome90','edge90','firefox90','safari15'], // 學校較舊的平板與電腦也能用
    chunkSizeWarningLimit:700,                           // three.js 本來就大，在背後載入
    rollupOptions:{input:{main:'index.html',showcase:'showcase.html'}}
  }
});
