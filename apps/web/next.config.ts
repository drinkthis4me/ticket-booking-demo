import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@ticket-booking/ui"],
  rewrites: async () => {
    return {
      fallback: [
        {
          source: "/api/:path*",
          destination: `${process.env.API_URL}/api/:path*`,
        },
      ],
    };
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
  experimental: {
    // https://docs.nestjs.com/recipes/nextjs
    proxyClientMaxBodySize: "100mb",
    proxyTimeout: 120_000,
  },
};

export default nextConfig;
