import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["unpdf", "mammoth", "nodemailer"],
  devIndicators: false,
  outputFileTracingIncludes: {
    "/*": ["./prisma/demo.db"],
  },
};

export default nextConfig;
