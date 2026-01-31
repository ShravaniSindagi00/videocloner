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

      // ⚠️ don't do max (redis rate limit)
      instances: 2,
      exec_mode: "cluster",

      node_args: "--env-file=.env.production",
      autorestart: true,
      watch: false,

      output: "/var/www/next-app/shared/logs/worker-out-%i.log",
      error: "/var/www/next-app/shared/logs/worker-err-%i.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      merge_logs: false,
    },
  ],
};
