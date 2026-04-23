/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["three", "three-bvh-csg", "three-mesh-bvh"],
};

export default nextConfig;
