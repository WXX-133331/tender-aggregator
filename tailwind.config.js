/** @type {import('tailwindcss').Config} */
export default {
  content: ['./client/index.html', './client/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          900: '#0E0E10',
          800: '#16161A',
          700: '#1F1F25',
          600: '#2A2A2E',
          500: '#3A3A3F',
        },
        paper: {
          50: '#F8F4EB',
          100: '#F4EFE6',
          200: '#E9E1D2',
          300: '#D9D2C5',
          400: '#BFB6A6',
        },
        vermilion: {
          500: '#B5351B',
          600: '#9A2A14',
          400: '#D04E32',
        },
        bronze: {
          500: '#A47E3B',
          400: '#C39A55',
          300: '#D8B881',
        },
        region: {
          js: '#7B8FA1', // 灰蓝
          zj: '#5B7A60', // 墨绿
          sh: '#B5351B', // 朱砂
          ah: '#8A6B3B', // 赭石
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Source Han Serif SC"', 'Georgia', 'serif'],
        sans: ['"Noto Sans SC"', '"PingFang SC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', 'Consolas', 'monospace'],
      },
      keyframes: {
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
        scan: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        slideUp: 'slideUp 0.5s ease-out forwards',
        flicker: 'flicker 2.4s ease-in-out infinite',
        scan: 'scan 6s linear infinite',
      },
    },
  },
  plugins: [],
};
