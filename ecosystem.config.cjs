module.exports = {
  apps: [
    {
      name: 'life-dashboard',
      script: 'node_modules/.bin/next',
      args: 'start -p 3000',
      cwd: '/home/user/webapp',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        DATABASE_URL: 'file:/home/user/webapp/dev.db',
        NEXTAUTH_SECRET: 'your-super-secret-key-change-in-production-min-32-chars',
        NEXTAUTH_URL: 'http://localhost:3000',
      },
      watch: false,
      instances: 1,
      exec_mode: 'fork',
    },
  ],
}
