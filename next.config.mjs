/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      // Profile photos are sent as compressed data URLs.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
