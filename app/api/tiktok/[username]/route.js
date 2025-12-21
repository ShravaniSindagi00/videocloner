// import { scrapeTikTokConfig } from '@/lib/tiktok';

// export async function GET(request, { params }) {
//   const { username } = await params;

//   if (!username) {
//     return Response.json({ error: 'Username required' }, { status: 400 });
//   }

//   try {
//     console.log(`Scraping TikTok for: ${username}`);
//     const videos = await scrapeTikTokConfig(username);
//     return Response.json({ videos });
//   } catch (error) {
//     console.error("TikTok scraping error:", error);
//     return Response.json({ error: error.message }, { status: 500 });
//   }
// }

