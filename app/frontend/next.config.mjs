/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone", // a small server bundle for the container image
  poweredByHeader: false,
};

export default nextConfig;
