import type { Config } from "tailwindcss";

// Pre-generate arbitrary percent/pixel dimensions to avoid Tailwind safelist warnings
const dimensionPrefixes = ["w", "h", "min-w", "min-h", "max-w", "max-h"]
const percentRange = Array.from({ length: 200 }, (_, i) => i + 1) // 1%..200%
const percentClasses = dimensionPrefixes.flatMap((prefix) => percentRange.map((n) => `${prefix}-[${n}%]`))
const pxRange = Array.from({ length: 200 }, (_, i) => (i + 1) * 5) // 5px..1000px
const pxClasses = dimensionPrefixes.flatMap((prefix) => pxRange.map((n) => `${prefix}-[${n}px]`))

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  safelist: [
    // Core palette with neutrals
    { pattern: /(bg|text|border|ring)-(red|orange|yellow|amber|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|gray|slate|neutral|zinc|stone)-(50|100|200|300|400|500|600|700|800|900)/ },
    // Common single colors
    { pattern: /(bg|text|border|ring)-(white|black)/ },
    // Width/height including fractions and numbers
    { pattern: /(w|h|min-w|min-h|max-w|max-h)-(full|screen|[0-9]+\/[0-9]+|[0-9]+)/ },
    // Pre-generated percent widths/heights (1–200%)
    ...percentClasses,
    // Pre-generated pixel widths/heights (5px–1000px)
    ...pxClasses,
    // Spacing utilities
    { pattern: /(p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr)-(0|1|2|3|4|5|6|7|8|9|10|11|12)/ },
    // Gap utilities
    { pattern: /(gap)-(0|1|2|3|4|5|6|7|8|9|10|11|12)/ },
    // Display helpers
    { pattern: /(flex|grid|hidden|inline-block|inline-flex)/ },
    // Text helpers often authored in the code editor
    { pattern: /(text|font)-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|semibold|bold|medium|normal)/ },
    // Whitespace utilities (aliases for nowrap, etc.)
    { pattern: /(whitespace|text)-(nowrap|pre|pre-wrap)/ },
  ],
  theme: {
  	extend: {
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
