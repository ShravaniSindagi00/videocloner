import axios from "axios";

const API_KEY = process.env.SCRAPECREATORS_API_KEY;

export async function GET(request, { params }) {
  const { username } = await params;

  if (!username) {
    return Response.json({ error: "Username required" }, { status: 400 });
  }

  if (!API_KEY) {
    return Response.json(
      { error: "Missing SCRAPECREATORS_API_KEY" },
      { status: 500 },
    );
  }

  try {
    const profileResponse = await axios.get(
      `https://api.scrapecreators.com/v1/instagram/profile?handle=${username}`,
      {
        headers: {
          "x-api-key": API_KEY,
        },
      },
    );

    const user = profileResponse.data?.data?.user;

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    return Response.json({
      creatorId: user?.pk || user?.id || "", 
      id: user?.pk || user?.id || "", 
      username: user?.username || username,
      fullName: user?.full_name || "",
      bio: user?.biography || "",
      avatar: user?.profile_pic_url || "",
      followers: user?.edge_followed_by?.count || 0,
      following: user?.edge_follow?.count || 0,
      posts: user?.edge_owner_to_timeline_media?.count || 0,
      isPrivate: !!user?.is_private,
      isVerified: !!user?.is_verified,
      platform: "instagram",
    });
  } catch (error) {
    console.error(
      "Instagram profile API error:",
      error?.response?.data || error.message,
    );

    return Response.json(
      {
        error: "Failed fetching Instagram profile",
        message: error.message,
        status: error?.response?.status,
      },
      { status: 500 },
    );
  }
}
