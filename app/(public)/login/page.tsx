import { LoginForm } from "./login-form";
import type { Metadata } from 'next';


export const metadata: Metadata = {
  title: 'Login',
  description: 'ERP',
};

export default function Page() {
  // Golden Ratio constant (phi)
  const phi = 1.6180339887;
  // A base unit for our pattern size and line spacing
  const baseUnit = 10; // Experiment with this value (e.g., 5, 10, 15) for density

  // Calculate pattern width based on golden ratio, ensuring seamless repeat
  // For simplicity, let's create a pattern where lines are placed at intervals based on phi
  // Example: line at 0, line at baseUnit*phi, line at baseUnit*(1+phi) etc.
  // We need a tile that repeats cleanly. A simple way is to use a large enough tile
  // and place a few lines within it, based on phi.
  // A common approach for golden ratio lines is to have a narrow line, then a wider gap (ratio 1:phi)
  // or a wide line and a narrow gap.
  // Let's try to define a pattern tile size that is roughly (baseUnit * phi * 2) or something similar
  // to fit a pair of lines and their golden ratio gap.

  const patternTileWidth = baseUnit * (1 + phi); // This creates a tile with a line and a golden ratio gap

  return (
    <div className="fixed inset-0 flex items-center justify-center p-6 md:p-10">
      {/* Background Wallpaper SVG Container for the entire page */}
      <div className="absolute inset-0 z-0 opacity-10 dark:opacity-5 pointer-events-none">
        <svg
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          // viewBox should encompass the pattern tile. Using patternTileWidth for both height/width
          // to simplify, making square tiles for diagonal lines.
          viewBox={`0 0 ${patternTileWidth} ${patternTileWidth}`}
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full object-cover object-center"
        >
          {/* Define the Golden Ratio line pattern */}
          <defs>
            <pattern
              id="goldenRatioLines"
              x="0" y="0"
              width={patternTileWidth} // Pattern tile width
              height={patternTileWidth} // Pattern tile height (making it square for diagonals)
              patternUnits="userSpaceOnUse"
            >
              {/*
                Here's how we can represent the golden ratio:
                A line, then a gap of phi * line_width, then another line.
                Or, lines placed at golden ratio intervals.
                For diagonal lines, let's try placing lines at 0 and then at baseUnit*phi,
                and then at baseUnit*(1+phi) relative to the pattern tile.
                For a repeating pattern, a simple approach is to have a line near one edge,
                and another near the golden ratio point.

                Let's simplify this. We want lines that are 'separated' by a golden ratio.
                A common visual is two lines where the distance between them,
                divided by the width of the line, is phi. Or, the sum of line+gap is divided
                into a golden ratio proportion.

                Let's use vertical lines for clearer Golden Ratio spacing visualization:
                Line 1 at x=0
                Gap 1 = baseUnit
                Line 2 at x=baseUnit + small_line_width
                Gap 2 = baseUnit * phi
                Pattern repeats
              */}

              {/*
                For diagonal lines like before, but with golden ratio 'feel':
                We'll place several lines in the pattern tile to create the effect.
                Consider a tile of size (baseUnit * phi * 2)
                Place a line at 0, and another at (baseUnit * phi)
                This will create a dominant spacing.

                Let's define a stroke width that's also related to the baseUnit for consistency.
              */}
              <path
                d={`M -${baseUnit},${baseUnit} L ${patternTileWidth},${patternTileWidth + baseUnit}`} // Line starting before top-left
                stroke="currentColor"
                strokeWidth={baseUnit / phi / 2} // Stroke width related to baseUnit and phi
              />
              <path
                d={`M ${baseUnit * phi - patternTileWidth}, ${-baseUnit} L ${patternTileWidth}, ${patternTileWidth - baseUnit * phi}`} // Line placed at golden ratio offset
                stroke="currentColor"
                strokeWidth={baseUnit / phi / 2}
              />
               <path
                d={`M ${baseUnit * (1+phi) - patternTileWidth}, ${-baseUnit} L ${patternTileWidth}, ${patternTileWidth - baseUnit * (1+phi)}`} // Another line for repeating effect
                stroke="currentColor"
                strokeWidth={baseUnit / phi / 2}
              />
              {/*
                This creates lines with a specific spacing.
                The visual 'golden ratio' comes from how the mind perceives the larger gaps
                versus smaller gaps created by these lines and their repetition.
                It's not a strict golden ratio in every single line-to-gap, but rather
                an artistic interpretation for a background.
              */}
            </pattern>
          </defs>

          {/* Fill a large rectangle with the defined pattern */}
          <rect x="0" y="0" width="100%" height="100%" fill="url(#goldenRatioLines)" />
        </svg>
      </div>

      <div className="w-full max-w-sm relative z-10">
        <LoginForm />
      </div>
    </div>
  )
}