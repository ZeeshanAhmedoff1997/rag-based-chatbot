import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactCompiler: true,

  // The dev badge floats over the sidebar's sign-out control; move it clear.
  devIndicators: {
    position: 'bottom-right',
  },

  // Two lockfiles live above this app, so Next guesses the wrong workspace
  // root and warns on every build. Pin it to this directory.
  turbopack: {
    root: __dirname,
  },
}

export default nextConfig
