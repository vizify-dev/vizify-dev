import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      {
        source: "/auth/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/ai-resume-tailor",
        destination: "/ats-resume-tailoring",
        permanent: true,
      },
      {
        source: "/job-application-tracker",
        destination: "/job-board",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "vizify.dev" }],
        destination: "https://www.vizify.dev/:path*",
        permanent: true,
      },
    ];
  },
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: {
    rules: {
      "*.html": {
        condition: {
          path: /src\/lib\/(?:resume\/templates|table\/(?:tools\/(?:bar|script)|preview\/(?:document|interactive\.script|table|header-cell|row|data-cell|header-break))|jiraboard\/(?:templates\/[^/]+|runtime\/board\.script)|cards\/(?:templates\/[^/]+|runtime\/cards\.script)|certificates\/(?:templates\/[^/]+|runtime\/certificates\.script))\.html$/,
        },
        type: "text",
      },
      "*.css": {
        condition: {
          path: /src\/lib\/(?:table\/(?:tools\/bar|preview\/(?:base|interactive|print))|jiraboard\/styles\/.*|cards\/styles\/.*|certificates\/styles\/.*)\.css$/,
        },
        type: "text",
      },
      "*.txt": {
        condition: {
          path: /src\/lib\/(?:table\/(?:tools\/runtime|preview\/interactive\.runtime)|jiraboard\/runtime\/board\.runtime|cards\/runtime\/cards\.runtime|certificates\/runtime\/certificates\.runtime)\.generated\.txt$/,
        },
        type: "text",
      },
      "*.ts": {
        condition: {
          all: [
            {
              path: /src\/lib\/table\/(tools\/runtime|preview\/interactive\.runtime)\.ts$/,
            },
            { query: "?raw" },
          ],
        },
        loaders: [require.resolve("./scripts/ts-to-text-loader.cjs")],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
