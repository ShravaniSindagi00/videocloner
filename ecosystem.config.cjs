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
      script: "worker.js",
      cwd: "/var/www/next-app/shared/worker",
      interpreter: "node",
      interpreter_args: "--env-file=.env.production",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 10,
      restart_delay: 3000,
    },
  ],
};
