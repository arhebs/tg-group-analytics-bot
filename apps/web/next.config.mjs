import path from 'node:path'

import dotenv from 'dotenv'

// Load repo-root .env for local dev.
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') })

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@tg-analytics/shared']
}

export default nextConfig
