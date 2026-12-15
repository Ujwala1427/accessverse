import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.join(__dirname, 'index.html'),
    path.join(__dirname, 'src/**/*.{js,ts,jsx,tsx}'),
  ],
  theme: {
    extend: {
      colors: {
        background: '#F7F6F0', // Warm ivory
        card: '#FFFFFF',       // Card background
        primary: {
          DEFAULT: '#245C4A',  // Forest green
          hover: '#1B4739',
          light: '#2E735D',
        },
        secondary: {
          DEFAULT: '#398C83',  // Teal
          hover: '#2E7069',
          light: '#4EABA0',
        },
        sage: {
          DEFAULT: '#DCE9DF',  // Soft accent
          light: '#EDF4EE',
          dark: '#BACFC0',
        },
        charcoal: {
          DEFAULT: '#26342F',  // Primary text
          muted: '#3C4D46',
        },
        muted: '#78847D',      // Secondary text
        barrier: {
          DEFAULT: '#E45B56',  // Active barrier coral red
          hover: '#CD4742',
          light: '#FBEBEA',
        },
        route: {
          green: '#279B65',    // Alternative route green
          red: '#E45B56',      // Blocked route red
        },
        warning: {
          DEFAULT: '#E8A43A',  // Warning amber
          light: '#FDF6EB',
        },
        softborder: '#E6EAE5', // Borders
      },
      fontFamily: {
        serif: ['"Newsreader"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 2px 12px -2px rgba(36, 92, 74, 0.08)',
        'elevated': '0 10px 30px -4px rgba(36, 92, 74, 0.12)',
        'floating': '0 20px 40px -6px rgba(38, 52, 47, 0.16)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ring-expand': 'ringExpand 2s infinite',
      },
      keyframes: {
        ringExpand: {
          '0%': { transform: 'scale(0.8)', opacity: '1' },
          '100%': { transform: 'scale(2.2)', opacity: '0' },
        }
      }
    },
  },
  plugins: [],
}

