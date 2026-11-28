import type { NextConfig } from "next";

const config: NextConfig = { poweredByHeader: false, async headers(){return [{source:"/admin-sw.js",headers:[{key:"Cache-Control",value:"no-cache, no-store, must-revalidate"},{key:"Service-Worker-Allowed",value:"/admin/"}]}]}, allowedDevOrigins: ["terminal.local"] };
export default config;
