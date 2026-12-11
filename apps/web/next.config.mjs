/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  experimental: {
    cpus: 1,
    forceSwcTransforms: true,
  },
}
 
export default nextConfig
