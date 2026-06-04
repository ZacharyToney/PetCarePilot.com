import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  /* config options here */
};

// Wrapped for Sentry runtime error capture. No SENTRY_AUTH_TOKEN set → source-map
// upload is skipped (fine for MVP); errors still report with minified stacks.
export default withSentryConfig(nextConfig, {
  silent: !process.env.CI,
  disableLogger: true,
});
