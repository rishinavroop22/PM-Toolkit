import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // A package-lock.json in the user's home folder confuses root detection; pin it here.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
