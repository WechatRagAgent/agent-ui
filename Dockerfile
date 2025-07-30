# 多阶段构建 - 依赖安装阶段
FROM node:20-alpine AS deps

# 安装系统依赖
RUN apk add --no-cache libc6-compat

WORKDIR /app

# 复制包管理文件
COPY package.json package-lock.json ./

# 安装生产依赖
RUN npm ci --only=production --frozen-lockfile && npm cache clean --force

# 构建阶段
FROM node:20-alpine AS builder

WORKDIR /app

# 复制包管理文件并安装所有依赖（包括开发依赖）
COPY package.json package-lock.json ./
RUN npm ci --frozen-lockfile

# 复制源代码
COPY . .

# 构建应用
RUN npm run build && npm cache clean --force

# 运行时阶段
FROM node:20-alpine AS runner

WORKDIR /app

# 安装curl用于健康检查
RUN apk add --no-cache curl

# 创建非root用户
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# 复制 standalone 构建产物
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# 设置文件权限
RUN chown -R nextjs:nodejs /app
USER nextjs

# 设置环境变量
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/ || exit 1

# 启动应用
CMD ["node", "server.js"]