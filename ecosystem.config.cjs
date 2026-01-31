module.exports = {
  apps: [
    {
      name: "next-app",
      cwd: process.env.APP_DIR,
      script: "node_modules/next/dist/bin/next",
      args: "start -p " + process.env.PORT,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
    },

    // ✅ WORKER
    {
      name: "worker",
      cwd: "/var/www/next-app/shared/worker",
      script: "worker.js",
      instances: 1,
      exec_mode: "fork",
      node_args: "--env-file=.env.production",
      autorestart: true,
      watch: false,

      output: "/var/www/next-app/shared/logs/worker-out.log",
      error: "/var/www/next-app/shared/logs/worker-err.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
    },
  ],
};
