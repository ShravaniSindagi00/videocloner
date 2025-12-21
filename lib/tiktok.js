// import puppeteer from 'puppeteer';

// // --- Puppeteer Scraping Logic ---
// export async function scrapeTikTokConfig(username) {
//   const browser = await puppeteer.launch({
//     headless: "new",
//     args: [
//       '--no-sandbox',
//       '--disable-setuid-sandbox',
//       '--disable-blink-features=AutomationControlled',
//       '--disable-dev-shm-usage',
//       '--disable-accelerated-2d-canvas',
//       '--no-first-run',
//       '--no-zygote',
//       '--single-process',
//       '--disable-gpu'
//     ],
//     ...(process.env.PUPPETEER_CACHE_DIR && {
//       cacheDirectory: process.env.PUPPETEER_CACHE_DIR
//     })
//   });

//   const page = await browser.newPage();

//   // Set user agent to avoid immediate blocking
//   await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

//   try {
//     await page.goto(`https://www.tiktok.com/@${username}`, { waitUntil: 'networkidle2', timeout: 30000 });

//     // Simple scraping strategy: Look for video elements
//     const videos = await page.evaluate(() => {
//       const items = document.querySelectorAll('[data-e2e="user-post-item"]');
//       return Array.from(items).map(item => {
//         const desc = item.querySelector('[data-e2e="user-post-item-desc"] a')?.innerText || "";
//         const viewsStr = item.querySelector('[data-e2e="video-views"]')?.innerText || "0";
//         // Convert views string (e.g. "1.2M") to number roughly for sorting if needed, but keeping string for display
//         return {
//           platform: 'tiktok',
//           description: desc,
//           views: viewsStr,
//           link: item.querySelector('a')?.href || ""
//         };
//       }).slice(0, 10); // Get first 10
//     });

//     await browser.close();
//     return videos;
//   } catch (e) {
//     console.error("TikTok scrape error:", e);
//     await browser.close();
//     return [];
//   }
// }

