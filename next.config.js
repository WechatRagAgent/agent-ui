const packageJson = require('./package.json');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // 启用 standalone 输出模式，优化 Docker 部署
  output: 'standalone',
  
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
};

module.exports = nextConfig;